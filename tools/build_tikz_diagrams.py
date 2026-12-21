"""Build standalone TikZ/pgfplots quiz diagrams into SVG and/or PNG.

Compiles inside a local temp directory outside OneDrive so XeLaTeX build
artifacts never trigger sync locks. Uses dvisvgm (--no-fonts) for crisp
font-independent SVGs and PyMuPDF (fitz) for white-background PNGs.
"""

from __future__ import annotations

import argparse
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import fitz  # PyMuPDF


SVG_DIM_RE = re.compile(r"(?:width|height)\s*=\s*['\"]([0-9]+(?:\.[0-9]+)?)(?:pt|bp|px)?['\"]")
SVG_WIDTH_RE = re.compile(r"<svg\b[^>]*\bwidth\s*=\s*['\"]([0-9]+(?:\.[0-9]+)?)(?:pt|bp|px)?['\"]", re.IGNORECASE | re.DOTALL)
SVG_HEIGHT_RE = re.compile(r"<svg\b[^>]*\bheight\s*=\s*['\"]([0-9]+(?:\.[0-9]+)?)(?:pt|bp|px)?['\"]", re.IGNORECASE | re.DOTALL)
SVG_DRAWN_RE = re.compile(
    r"<path\b[^>]*(?:\bstroke|\bfill)\s*=|<(?:line|rect|circle|ellipse|polygon|polyline)\b",
    re.IGNORECASE,
)


def validate_svg(svg_path: Path) -> tuple[bool, str]:
    """Ensure the generated SVG has reasonable dimensions, drawn geometry, and visible opacity."""
    if not svg_path.exists():
        return False, "SVG file was not created"
    text = svg_path.read_text(encoding="utf-8", errors="replace")
    wm = SVG_WIDTH_RE.search(text)
    hm = SVG_HEIGHT_RE.search(text)
    if not wm or not hm:
        return False, "missing numeric width/height attributes"
    width = float(wm.group(1))
    height = float(hm.group(1))
    if width < 30.0 or height < 30.0:
        return False, f"suspiciously small SVG dimensions ({width:.1f} x {height:.1f})"
    body = text.split("</defs>", 1)[1] if "</defs>" in text else text
    if not SVG_DRAWN_RE.search(body):
        return False, "SVG body contains no drawn vector shapes/paths after </defs>"
    zero_opacity_count = len(re.findall(r"(?:stroke-opacity|fill-opacity|(?<![a-z-])opacity)\s*=\s*['\"]0(?:\.0+)?['\"]", body))
    if zero_opacity_count > 5:
        return False, f"SVG contains {zero_opacity_count} invisible opacity=0 elements"
    return True, f"{width:.1f} x {height:.1f}"


def collect_tex_files(target_dir: Path, single_file: Path | None) -> list[Path]:
    if single_file is not None:
        return [single_file.resolve()]
    files: list[Path] = []
    for p in sorted(target_dir.rglob("*.tex")):
        if p.name == "tikz_common.tex":
            continue
        files.append(p.resolve())
    return files


def build_env(common_dir: Path, tex_dir: Path) -> dict[str, str]:
    env = os.environ.copy()
    existing = env.get("TEXINPUTS", "")
    sep = os.pathsep
    parts = [str(common_dir), str(tex_dir)]
    if existing:
        parts.append(existing)
    # Trailing separator tells kpathsea to still search default TeX trees
    env["TEXINPUTS"] = sep.join(parts) + sep
    return env


def run_cmd(cmd: list[str], cwd: Path, env: dict[str, str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        cmd,
        cwd=str(cwd),
        env=env,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


def compile_diagram(
    tex_file: Path,
    common_dir: Path,
    out_dir: Path,
    fmt: str,
    dpi: int,
) -> bool:
    stem = tex_file.stem
    build_root = Path(tempfile.gettempdir()) / "quiz-tikz-build"
    build_root.mkdir(parents=True, exist_ok=True)
    work_dir = Path(tempfile.mkdtemp(prefix=f"{stem}_", dir=build_root))
    env = build_env(common_dir, tex_file.parent)

    try:
        local_tex = work_dir / tex_file.name
        shutil.copy2(tex_file, local_tex)

        res = run_cmd(
            ["xelatex", "-interaction=nonstopmode", "-halt-on-error", local_tex.name],
            work_dir,
            env,
        )
        if res.returncode != 0:
            print(f"[FAIL] xelatex PDF failed for {tex_file.name}:\n{res.stdout[-1200:]}\n{res.stderr[-600:]}")
            return False

        pdf_file = work_dir / f"{stem}.pdf"

        if fmt in ("svg", "both"):
            svg_out = out_dir / f"{stem}.svg"
            res_svg = run_cmd(
                ["pdftocairo", "-svg", str(pdf_file), str(svg_out)],
                work_dir,
                env,
            )
            if res_svg.returncode != 0 or not svg_out.exists():
                print(f"[FAIL] pdftocairo -svg failed for {tex_file.name}:\n{res_svg.stdout[-800:]}\n{res_svg.stderr[-800:]}")
                return False
            valid, info = validate_svg(svg_out)
            if not valid:
                print(f"[FAIL] invalid SVG for {tex_file.name}: {info}")
                return False
            print(f"[OK] SVG -> {svg_out} ({info})")

        if fmt in ("png", "both"):
            png_out = out_dir / f"{stem}.png"
            doc = fitz.open(str(pdf_file))
            try:
                page = doc[0]
                zoom = dpi / 72.0
                pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
                pix.save(str(png_out))
            finally:
                doc.close()
            print(f"[OK] PNG -> {png_out}")

        return True
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)


def main() -> int:
    parser = argparse.ArgumentParser(description="Compile standalone TikZ/pgfplots quiz diagrams.")
    parser.add_argument("--dir", type=Path, default=Path("tools/tikz"), help="Directory containing .tex diagrams")
    parser.add_argument("--file", type=Path, default=None, help="Compile a single .tex file")
    parser.add_argument("--out-dir", type=Path, default=Path("public/assets/images"), help="Output directory")
    parser.add_argument("--format", choices=("svg", "png", "both"), default="svg", help="Output format")
    parser.add_argument("--dpi", type=int, default=300, help="DPI for PNG output")
    args = parser.parse_args()

    script_dir = Path(__file__).resolve().parent
    common_dir = script_dir / "tikz"
    out_dir = args.out_dir.resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    tex_files = collect_tex_files(args.dir.resolve(), args.file)
    if not tex_files:
        print(f"No .tex diagrams found in {args.dir}")
        return 0

    failures = 0
    for tex_file in tex_files:
        if not compile_diagram(tex_file, common_dir, out_dir, args.format, args.dpi):
            failures += 1

    if failures:
        print(f"\nCompleted with {failures} failure(s).")
        return 1
    print(f"\nAll {len(tex_files)} diagram(s) built cleanly.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
