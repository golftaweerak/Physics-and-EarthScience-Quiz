import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { convertTextToLatex, generateLatexDocument } from '../scripts/tex-exporter.js';

function readRepoFile(relPath) {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('tex-exporter: convertTextToLatex', () => {
  it('escapes LaTeX special characters outside math while preserving math tokens verbatim', () => {
    const input = 'คิดเป็น 50% ของพื้นที่ & A_1 #2 เมื่อ \\(F = \\frac{1}{2}kx^2\\) และ $E_k = 10$';
    const out = convertTextToLatex(input);
    expect(out).toContain('50\\%');
    expect(out).toContain('\\&');
    expect(out).toContain('A\\_1');
    expect(out).toContain('\\#2');
    expect(out).toContain('\\(F = \\frac{1}{2}kx^2\\)');
    expect(out).toContain('$E_k = 10$');
  });

  it('converts supported inline HTML tags and Unicode math symbols cleanly', () => {
    const input = '<b>แรง</b> 2×10<sup>3</sup> N มุม 37°<br>และค่า <i>μ</i><sub>k</sub> ≥ 0.2';
    const out = convertTextToLatex(input);
    expect(out).toContain('\\textbf{แรง}');
    expect(out).toContain('\\(\\times\\)');
    expect(out).toContain('\\textsuperscript{3}');
    expect(out).toContain('\\(^\\circ\\)');
    expect(out).toContain('\\\\');
    expect(out).toContain('\\textit{\\(\\mu\\)}');
    expect(out).toContain('\\textsubscript{k}');
    expect(out).toContain('\\(\\ge\\)');
  });
});

describe('tex-exporter: generateLatexDocument', () => {
  const sampleQuiz = {
    id: 'phy_m4/sample_set',
    title: 'แนวข้อสอบทดลอง 100%',
    category: 'PhysicsM4',
    questions: [
      {
        question: 'วัตถุมวล \\(2\\text{ kg}\\) เคลื่อนที่ด้วยอัตราเร็วคงที่ \\(5\\text{ m/s}\\) แรงลัพธ์เป็นเท่าใด',
        choices: ['\\(0\\text{ N}\\)', '\\(5\\text{ N}\\)', '\\(10\\text{ N}\\)', '\\(25\\text{ N}\\)'],
        answer: '\\(0\\text{ N}\\)',
        explanation: 'อัตราเร็วคงที่ทำให้ \\(a = 0\\) ดังนั้น \\(\\sum F = 0\\)',
        subCategory: { main: 'บทที่ 3: แรงและกฎการเคลื่อนที่', specific: 'กฎข้อที่ 1' },
      },
      {
        question: "จากกราฟแรงกับระยะยืด ข้อใดถูก<br><br><div class='flex justify-center my-3'><img src='../assets/images/phy_m4_mid2-exam-1_fx_spring.png' alt='กราฟ'></div>",
        choices: ['สปริง X แข็งกว่า', 'สปริง Y แข็งกว่า', 'พลังงานเท่ากัน', 'สรุปไม่ได้'],
        answer: 'สปริง X แข็งกว่า',
        hint: 'ดูความชันของกราฟ',
        subCategory: { main: 'บทที่ 5: งานและพลังงาน', specific: 'พลังงานศักย์ยืดหยุ่น' },
      },
      {
        type: 'fill-in-number',
        question: 'หางานเมื่อออกแรง \\(10\\text{ N}\\) ลากวัตถุได้ระยะ \\(4\\text{ m}\\)',
        answer: '40',
        unit: 'J',
        explanation: '\\(W = Fs = 10 \\times 4 = 40\\text{ J}\\)',
        scenarioTitle: 'การลากกล่อง',
        scenarioDescription: 'ออกแรงขนานพื้น <b>100%</b> ไม่มีแรงเสียดทาน',
        subCategory: { main: 'บทที่ 5: งานและพลังงาน', specific: 'งาน' },
      },
      {
        type: 'multiple-select',
        question: 'ข้อใดเป็นปริมาณเวกเตอร์ทั้งหมด',
        choices: ['ความเร็ว', 'อัตราเร็ว', 'ความเร่ง', 'มวล'],
        answer: ['ความเร็ว', 'ความเร่ง'],
        explanation: 'ความเร็วและความเร่งมีทั้งขนาดและทิศทาง',
      },
    ],
  };

  it('omits ALL solutions, answers, hints, and explanations when includeSolutions is false', () => {
    const tex = generateLatexDocument(sampleQuiz, { includeSolutions: false });
    expect(tex).toContain('\\usepackage[autoresume]{lulla}');
    expect(tex).not.toContain('solutions,autoresume');
    expect(tex).not.toContain('solutioncard');
    expect(tex).not.toContain('เฉลยและคำอธิบายละเอียด');
    expect(tex).not.toContain('อัตราเร็วคงที่ทำให้');
    expect(tex).not.toContain('ดูความชันของกราฟ');

    // Exam structures present
    expect(tex).toContain('\\choiceinline');
    expect(tex).toContain('\\begin{questionfig}');
    expect(tex).toContain('\\IfFileExists{phy_m4_mid2-exam-1_fx_spring.png}');
    expect(tex).toContain('\\begin{lawbox}{สถานการณ์: การลากกล่อง}');
    expect(tex).toContain('\\textbf{ตอบ}');
    expect(tex).toContain('(เลือกตอบได้มากกว่า 1 ข้อ)');
    expect(tex).toContain('\\bubblesheet{4}');
  });

  it('emits solutioncard blocks with Thai choice letters and numeric answers when includeSolutions is true', () => {
    const tex = generateLatexDocument(sampleQuiz, { includeSolutions: true });
    expect(tex).toContain('\\usepackage[solutions,autoresume]{lulla}');
    expect(tex).toContain('\\topickey{เฉลยและคำอธิบายละเอียด}');
    expect(tex).toContain('\\begin{solutioncard}{1}');
    expect(tex).toContain('}{ก}');
    expect(tex).toContain('\\solconcept อัตราเร็วคงที่ทำให้');
    expect(tex).toContain('\\begin{solutioncard}{2}');
    expect(tex).toContain('\\solconcept ดูความชันของกราฟ');
    expect(tex).toContain('\\begin{solutioncard}{3}');
    expect(tex).toContain('}{40 J}');
    expect(tex).toContain('\\begin{solutioncard}{4}');
    expect(tex).toContain('}{ก, ค}');
  });
});

describe('Security guard: solution export restricted to teacher-gated preview-data.html', () => {
  it('exposes only exam-only .tex/.txt export buttons on public preview.html', () => {
    const previewHtml = readRepoFile('preview.html');
    expect(previewHtml).toContain('id="export-tex-btn"');
    expect(previewHtml).toContain('id="export-txt-btn"');
    expect(previewHtml).not.toContain('export-tex-key-btn');
    expect(previewHtml).not.toContain('export-txt-key-btn');
  });

  it('exposes both exam and solution .tex export buttons on preview-data.html', () => {
    const previewDataHtml = readRepoFile('preview-data.html');
    expect(previewDataHtml).toContain('id="export-tex-btn"');
    expect(previewDataHtml).toContain('id="export-tex-key-btn"');
  });

  it('enforces isTeacherPreviewDataPage check in scripts/preview.js before allowing solutions', () => {
    const previewJs = readRepoFile('scripts/preview.js');
    expect(previewJs).toContain("const isTeacherPreviewDataPage = Boolean(document.getElementById('preview-data-shell'));");
    expect(previewJs).toContain('const allowSolutions = Boolean(includeSolutions && isTeacherPreviewDataPage);');
    expect(previewJs).toContain('const allowKey = Boolean(includeKey && isTeacherPreviewDataPage);');
  });
});
