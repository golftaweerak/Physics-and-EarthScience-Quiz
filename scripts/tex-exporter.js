import { EARTH_SCIENCE_BASIC_SYLLABUS, PHYSICS_SYLLABUS } from '../data/sub-category-data.js';

const THAI_CHOICES = ['ก', 'ข', 'ค', 'ง', 'จ', 'ฉ', 'ช', 'ซ'];

const HTML_ENTITIES = {
    '&nbsp;': ' ',
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&deg;': '°',
    '&times;': '×',
    '&divide;': '÷',
    '&minus;': '−',
    '&plusmn;': '±',
    '&le;': '≤',
    '&ge;': '≥',
    '&ne;': '≠',
    '&mu;': 'μ',
    '&alpha;': 'α',
    '&beta;': 'β',
    '&gamma;': 'γ',
    '&theta;': 'θ',
    '&lambda;': 'λ',
    '&pi;': 'π',
    '&sigma;': 'σ',
    '&omega;': 'ω',
    '&Delta;': 'Δ',
    '&Omega;': 'Ω',
    '&rarr;': '→',
    '&ndash;': '–',
    '&mdash;': '—',
};

const MATH_TOKEN_RE = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$(?!\$)[^$\n]+?\$)/g;

/**
 * Finds the short learning outcome code (e.g., "ว 3.1 ม.6/1") for a given question.
 * Mirrors the lookup used in scripts/txt-exporter.js.
 */
function getIndicatorCode(question, categoryKey) {
    if (!question?.subCategory || typeof question.subCategory !== 'object' || !categoryKey) {
        return '';
    }

    const { main: mainCat, specific: specificCat } = question.subCategory;
    let learningOutcome = '';

    if (categoryKey === 'EarthSpaceScienceBasic') {
        for (const unit of EARTH_SCIENCE_BASIC_SYLLABUS.units || []) {
            const chapter = (unit.chapters || []).find((ch) => ch.title === mainCat);
            if (!chapter) continue;
            if ((chapter.learningOutcomes || []).includes(specificCat)) {
                learningOutcome = specificCat;
                break;
            }
            if ((chapter.specificTopics || []).includes(specificCat)) {
                if (chapter.learningOutcomes && chapter.learningOutcomes.length > 0) {
                    learningOutcome = chapter.learningOutcomes[0];
                }
                break;
            }
        }
    } else if (categoryKey.startsWith('PhysicsM')) {
        const gradeKey = categoryKey.replace('PhysicsM', 'm');
        const gradeSyllabus = PHYSICS_SYLLABUS[gradeKey];
        if (gradeSyllabus) {
            const chapter = (gradeSyllabus.chapters || []).find((ch) => ch.title === mainCat);
            if (chapter && (chapter.learningOutcomes || []).includes(specificCat)) {
                learningOutcome = specificCat;
            }
        }
    }

    if (learningOutcome) {
        const match = learningOutcome.match(/^(ว\s[\d.]+\sม\.[\d/]+)|(^\d+)/);
        if (match) {
            return (match[1] || match[2]).trim().replace(/\.$/, '');
        }
    }
    return '';
}

function getSubCategoryLabel(question) {
    if (!question?.subCategory) return '';
    if (typeof question.subCategory === 'string') return question.subCategory.trim();
    const parts = [];
    if (question.subCategory.main) parts.push(question.subCategory.main);
    if (question.subCategory.specific) {
        const short = String(question.subCategory.specific).trim();
        parts.push(short.length > 36 ? `${short.slice(0, 35)}…` : short);
    }
    return parts.join(' • ');
}

function decodeHtmlEntities(str) {
    return str.replace(/&[a-zA-Z0-9#]+;/g, (entity) => HTML_ENTITIES[entity] ?? entity);
}

function escapeLatexPlainText(text) {
    let out = decodeHtmlEntities(text);

    // Replace backslash first using a temporary private-use sentinel so later escapes stay clean
    out = out
        .replace(/\\/g, '\uE000BS\uE001')
        .replace(/\{/g, '\\{')
        .replace(/\}/g, '\\}')
        .replace(/%/g, '\\%')
        .replace(/&/g, '\\&')
        .replace(/#/g, '\\#')
        .replace(/_/g, '\\_')
        .replace(/\^/g, '\\textasciicircum{}')
        .replace(/~/g, '\\textasciitilde{}')
        .replace(/\$/g, '\\$')
        .replace(/\uE000BS\uE001/g, '\\textbackslash{}');

    // Normalize common Unicode math/typography characters outside math mode
    out = out
        .replace(/°/g, '\\(^\\circ\\)')
        .replace(/²/g, '\\(^2\\)')
        .replace(/³/g, '\\(^3\\)')
        .replace(/×/g, '\\(\\times\\)')
        .replace(/÷/g, '\\(\\div\\)')
        .replace(/±/g, '\\(\\pm\\)')
        .replace(/≤/g, '\\(\\le\\)')
        .replace(/≥/g, '\\(\\ge\\)')
        .replace(/≠/g, '\\(\\ne\\)')
        .replace(/→/g, '\\(\\rightarrow\\)')
        .replace(/←/g, '\\(\\leftarrow\\)')
        .replace(/[µμ]/g, '\\(\\mu\\)')
        .replace(/−/g, '-')
        .replace(/—/g, '---')
        .replace(/–/g, '--');

    return out;
}

function normalizeMathToken(mathToken) {
    return mathToken
        .replace(/°/g, '^\\circ')
        .replace(/×/g, '\\times ')
        .replace(/÷/g, '\\div ')
        .replace(/±/g, '\\pm ')
        .replace(/≤/g, '\\le ')
        .replace(/≥/g, '\\ge ')
        .replace(/≠/g, '\\ne ')
        .replace(/−/g, '-')
        .replace(/[µμ]/g, '\\mu ')
        .replace(/²/g, '^2')
        .replace(/³/g, '^3');
}

function convertNonMathSegment(segment) {
    if (!segment) return '';

    // Convert supported inline HTML tags into sentinels while preserving nesting
    const wrappers = [];
    const stash = (latex) => {
        const idx = wrappers.length;
        wrappers.push(latex);
        return `\uE010${idx}\uE011`;
    };

    let text = segment
        .replace(/\r\n/g, '\n')
        .replace(/<br\s*\/?>/gi, () => stash(' \\\\\n'))
        .replace(/<\/p>\s*<p[^>]*>/gi, () => stash('\n\n'))
        .replace(/<\/?(?:p|div|span)[^>]*>/gi, '');

    const tagPatterns = [
        { re: /<(?:b|strong)[^>]*>([\s\S]*?)<\/(?:b|strong)>/gi, wrap: (inner) => `\\textbf{${convertNonMathSegment(inner)}}` },
        { re: /<(?:i|em)[^>]*>([\s\S]*?)<\/(?:i|em)>/gi, wrap: (inner) => `\\textit{${convertNonMathSegment(inner)}}` },
        { re: /<sub[^>]*>([\s\S]*?)<\/sub>/gi, wrap: (inner) => `\\textsubscript{${convertNonMathSegment(inner)}}` },
        { re: /<sup[^>]*>([\s\S]*?)<\/sup>/gi, wrap: (inner) => `\\textsuperscript{${convertNonMathSegment(inner)}}` },
    ];

    for (const { re, wrap } of tagPatterns) {
        text = text.replace(re, (_match, inner) => stash(wrap(inner)));
    }

    // Strip any remaining unknown HTML tags safely
    text = text.replace(/<[^>]*>/g, '');

    // Escape remaining plain text
    text = escapeLatexPlainText(text);

    // Restore LaTeX wrappers
    text = text.replace(/\uE010(\d+)\uE011/g, (_m, idx) => wrappers[Number(idx)] ?? '');

    // Normalize blank lines safely (avoid runaway newlines)
    return text.replace(/\n{3,}/g, '\n\n');
}

/**
 * Converts mixed Thai/HTML/KaTeX text into XeLaTeX-safe LaTeX string.
 * Math delimiters (`\(...\)`, `\[...\]`, `$...$`, `$$...$$`) are preserved untouched.
 * @param {unknown} raw
 * @returns {string}
 */
export function convertTextToLatex(raw) {
    if (raw === null || raw === undefined) return '';
    const input = String(raw);
    if (!input) return '';

    const out = [];
    let lastIndex = 0;
    MATH_TOKEN_RE.lastIndex = 0;

    let match;
    while ((match = MATH_TOKEN_RE.exec(input)) !== null) {
        if (match.index > lastIndex) {
            out.push(convertNonMathSegment(input.slice(lastIndex, match.index)));
        }
        out.push(normalizeMathToken(match[0]));
        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < input.length) {
        out.push(convertNonMathSegment(input.slice(lastIndex)));
    }

    return out.join('').trim();
}

function estimateVisibleLength(raw) {
    if (raw === null || raw === undefined) return 0;
    return String(raw)
        .replace(/<[^>]*>/g, '')
        .replace(/\\\(|\\\)|\\\[|\\\]|\$/g, '')
        .replace(/\\[a-zA-Z]+/g, 'x')
        .replace(/[{}]/g, '')
        .trim()
        .length;
}

function hasTallMath(raw) {
    return /\\(?:frac|dfrac|tfrac|sqrt|int|sum|prod|lim|begin|matrix)|\\\\/.test(String(raw ?? ''));
}

function extractImageBasename(imagePath) {
    if (!imagePath) return '';
    return String(imagePath).replace(/\\/g, '/').split('/').pop().split('?')[0].trim();
}

function extractInlineImage(question) {
    if (question?.image) {
        return {
            imageBase: extractImageBasename(question.image),
            cleanedQuestion: String(question.question || ''),
        };
    }
    const raw = String(question?.question || '');
    const imgMatch = raw.match(/<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/i);
    if (!imgMatch) {
        return { imageBase: '', cleanedQuestion: raw };
    }
    const imageBase = extractImageBasename(imgMatch[1]);
    // Strip the wrapper div/img and any redundant trailing <br> tags before it
    const cleanedQuestion = raw
        .replace(/(?:<br\s*\/?>\s*)*<div[^>]*>\s*<img\b[^>]*>\s*<\/div>/gi, '')
        .replace(/(?:<br\s*\/?>\s*)*<img\b[^>]*>/gi, '')
        .trim();
    return { imageBase, cleanedQuestion };
}

function formatImageInclude(basename, widthExpr = '\\linewidth') {
    const safeName = basename.replace(/\\/g, '/');
    const escapedDisplay = escapeLatexPlainText(safeName);
    const fallback = `\\fbox{\\parbox{0.92\\linewidth}{\\centering\\small [รูปประกอบ: {\\ttfamily ${escapedDisplay}}]}}`;
    return `\\IfFileExists{images/${safeName}}{\\includegraphics[width=${widthExpr}]{images/${safeName}}}{\\IfFileExists{${safeName}}{\\includegraphics[width=${widthExpr}]{${safeName}}}{${fallback}}}`;
}

function resolveAnswerInfo(question) {
    const choices = Array.isArray(question?.choices)
        ? question.choices
        : (Array.isArray(question?.options) ? question.options : null);

    const rawAnswer = question?.answer;
    if (rawAnswer === undefined || rawAnswer === null || String(rawAnswer).trim() === '') {
        return { headerLabel: '-', detailText: '—' };
    }

    if (choices && choices.length > 0) {
        const answers = Array.isArray(rawAnswer) ? rawAnswer : [rawAnswer];
        const letters = [];
        const texts = [];
        for (const ans of answers) {
            const ansStr = String(ans).trim();
            const idx = choices.findIndex((c) => String(c ?? '').trim() === ansStr);
            if (idx >= 0) {
                const letter = THAI_CHOICES[idx] || String(idx + 1);
                letters.push(letter);
                texts.push(`${letter}. ${convertTextToLatex(choices[idx])}`);
            } else {
                texts.push(convertTextToLatex(ansStr));
            }
        }
        return {
            headerLabel: letters.length > 0 ? letters.join(', ') : convertTextToLatex(answers.join(' / ')),
            detailText: texts.join(' และ '),
        };
    }

    const unit = question?.unit ? ` ${convertTextToLatex(question.unit)}` : '';
    const numLatex = convertTextToLatex(Array.isArray(rawAnswer) ? rawAnswer.join(' / ') : rawAnswer);
    return {
        headerLabel: `${numLatex}${unit}`,
        detailText: `${numLatex}${unit}`,
    };
}

function formatChoicesBlock(choices) {
    const converted = choices.map((c) => convertTextToLatex(c ?? ''));
    const maxLen = Math.max(...choices.map((c) => estimateVisibleLength(c)));
    const anyTall = choices.some((c) => hasTallMath(c));

    if (choices.length === 4 && !anyTall && maxLen <= 14) {
        return `    \\choiceinline{${converted[0]}}{${converted[1]}}{${converted[2]}}{${converted[3]}}`;
    }
    if (choices.length === 4 && !anyTall && maxLen <= 32) {
        return `    \\choicegrid{${converted[0]}}{${converted[1]}}{${converted[2]}}{${converted[3]}}`;
    }
    return converted.map((c) => `    \\item ${c}`).join('\n');
}

/**
 * Generates a complete XeLaTeX document formatted for `lulla.sty`.
 * When `includeSolutions` is false (default), NO answer keys, hints, or explanations are emitted.
 *
 * @param {object} quizData
 * @param {string} [quizData.id]
 * @param {string} [quizData.title]
 * @param {string} [quizData.category]
 * @param {Array<object>} quizData.questions
 * @param {object} [options]
 * @param {boolean} [options.includeSolutions=false]
 * @param {boolean} [options.includeBubbleSheet=true]
 * @param {string} [options.teacherName='ครูกอล์ฟ']
 * @param {string} [options.authorName='นายทวีรักษ์ ทูลพุทธา']
 * @returns {string}
 */
export function generateLatexDocument(quizData, options = {}) {
    const {
        includeSolutions = false,
        includeBubbleSheet = true,
        teacherName = 'ครูกอล์ฟ',
        authorName = 'นายทวีรักษ์ ทูลพุทธา',
    } = options;

    const questions = Array.isArray(quizData?.questions) ? quizData.questions.filter(Boolean) : [];
    const categoryKey = quizData?.category || '';
    const titleLatex = convertTextToLatex(quizData?.title || 'ชุดข้อสอบ');
    const teacherLatex = convertTextToLatex(teacherName);
    const authorLatex = convertTextToLatex(authorName);

    const referencedImages = [];
    for (const q of questions) {
        const { imageBase } = extractInlineImage(q);
        if (imageBase && !referencedImages.includes(imageBase)) {
            referencedImages.push(imageBase);
        }
    }

    const lines = [];
    lines.push('% !TEX program = xelatex');
    lines.push('% สร้างโดยระบบ Physics & Earth Science Quiz (lulla.sty format)');
    lines.push(`% โหมดเอกสาร: ${includeSolutions ? 'ข้อสอบพร้อมเฉลยละเอียด' : 'ข้อสอบอย่างเดียว'}`);
    lines.push('% วิธีคอมไพล์: วางไฟล์นี้คู่กับ lulla.sty และ lulla-common.sty แล้วรัน xelatex');
    if (referencedImages.length > 0) {
        lines.push(`% ไฟล์รูปภาพที่อ้างอิง (วางใน ./images/ หรือโฟลเดอร์เดียวกัน): ${referencedImages.join(', ')}`);
    }
    lines.push('\\documentclass[11pt,a4paper]{article}');
    lines.push(`\\usepackage[${includeSolutions ? 'solutions,autoresume' : 'autoresume'}]{lulla}`);
    lines.push('\\graphicspath{{./images/}{./}{./public/assets/images/}}');
    lines.push('');
    lines.push(`\\examheader{${titleLatex}}`);
    lines.push(`\\teachername{${teacherLatex}}`);
    lines.push(`\\authorname{${authorLatex}}`);
    lines.push(`\\title{${titleLatex}}`);
    lines.push(`\\exammeta{จำนวน ${questions.length} ข้อ}`);
    lines.push('');
    lines.push('\\begin{document}');
    lines.push('\\maketitle');
    lines.push('');

    let questionsOpen = false;
    let lastScenarioTitle = null;
    let mcqCount = 0;

    const openQuestions = () => {
        if (!questionsOpen) {
            lines.push('\\begin{questions}');
            questionsOpen = true;
        }
    };
    const closeQuestions = () => {
        if (questionsOpen) {
            lines.push('\\end{questions}');
            lines.push('');
            questionsOpen = false;
        }
    };

    for (const question of questions) {
        if (question.scenarioTitle && question.scenarioTitle !== lastScenarioTitle) {
            closeQuestions();
            lines.push(`\\begin{lawbox}{สถานการณ์: ${convertTextToLatex(question.scenarioTitle)}}`);
            if (question.scenarioDescription) {
                lines.push(convertTextToLatex(question.scenarioDescription));
            }
            lines.push('\\end{lawbox}');
            lines.push('');
            lastScenarioTitle = question.scenarioTitle;
        } else if (!question.scenarioTitle) {
            lastScenarioTitle = null;
        }

        openQuestions();

        const { imageBase, cleanedQuestion } = extractInlineImage(question);
        const code = getIndicatorCode(question, categoryKey);
        const codePrefix = code ? `{\\small\\textcolor{tbmuted}{(${escapeLatexPlainText(code)})}} ` : '';
        const multiSuffix = question.type === 'multiple-select' ? ' \\textit{(เลือกตอบได้มากกว่า 1 ข้อ)}' : '';
        const stem = `${codePrefix}${convertTextToLatex(cleanedQuestion)}${multiSuffix}`;

        const choices = Array.isArray(question.choices)
            ? question.choices
            : (Array.isArray(question.options) ? question.options : null);
        const hasChoices = Boolean(choices && choices.length > 0);

        if (hasChoices) {
            mcqCount++;
            const choicesBlock = formatChoicesBlock(choices);
            if (imageBase) {
                lines.push(`\\begin{questionfig}[0.66\\linewidth]{${stem}}{${formatImageInclude(imageBase)}}`);
                lines.push(choicesBlock);
                lines.push('\\end{questionfig}');
            } else {
                lines.push(`\\begin{question}{${stem}}`);
                lines.push(choicesBlock);
                lines.push('\\end{question}');
            }
        } else {
            lines.push('\\item \\begin{minipage}[t]{\\linewidth}');
            lines.push(stem);
            if (imageBase) {
                lines.push('\\par\\vspace{4pt}\\begin{center}');
                lines.push(formatImageInclude(imageBase, '0.55\\linewidth'));
                lines.push('\\end{center}');
            }
            const unitSuffix = question.unit ? ` ${convertTextToLatex(question.unit)}` : '';
            lines.push(`\\par\\vspace{6pt}\\noindent\\textbf{ตอบ}\\enspace\\rule{3.5cm}{0.4pt}${unitSuffix}`);
            lines.push('\\end{minipage}');
        }
        lines.push('');
    }

    closeQuestions();

    if (includeBubbleSheet && mcqCount > 0) {
        lines.push('\\par\\vspace{0.4cm}');
        lines.push(`\\bubblesheet{${questions.length}}`);
        lines.push('');
    }

    // STRICT GUARD: Never emit solution blocks unless explicitly requested
    if (includeSolutions === true) {
        lines.push('\\newpage');
        lines.push('\\topickey{เฉลยและคำอธิบายละเอียด}');
        lines.push('');

        questions.forEach((question, index) => {
            const qNum = index + 1;
            const subLabel = convertTextToLatex(getSubCategoryLabel(question) || `ข้อที่ ${qNum}`);
            const ansInfo = resolveAnswerInfo(question);

            lines.push(`\\begin{solutioncard}{${qNum}}{${subLabel}}{${ansInfo.headerLabel}}`);
            if (question.explanation) {
                lines.push(`\\solconcept ${convertTextToLatex(question.explanation)}`);
            } else if (question.hint) {
                lines.push(`\\solconcept ${convertTextToLatex(question.hint)}`);
            }
            lines.push(`\\solans{${ansInfo.detailText}}`);
            lines.push('\\end{solutioncard}');
            lines.push('');
        });
    }

    lines.push('\\end{document}');
    lines.push('');
    return lines.join('\n');
}

/**
 * Generates and downloads a `.tex` file (UTF-8) for the given quiz data in the browser.
 * @param {object} quizData
 * @param {boolean} [includeSolutions=false]
 */
export function exportQuizToTex(quizData, includeSolutions = false) {
    if (!quizData || !Array.isArray(quizData.questions) || quizData.questions.length === 0) {
        console.error('No quiz data available to export.');
        alert('ไม่มีข้อมูลสำหรับส่งออก หรือชุดข้อสอบที่เลือกว่างเปล่า');
        return;
    }

    try {
        const texContent = generateLatexDocument(quizData, { includeSolutions });
        const blob = new Blob([texContent], { type: 'application/x-tex;charset=utf-8' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const baseId = String(quizData.id || 'quiz').split(/[\\/]/).pop() || 'quiz';
        a.download = `${baseId}${includeSolutions ? '-solutions' : ''}.tex`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    } catch (error) {
        console.error('Error creating TEX file:', error);
        alert('เกิดข้อผิดพลาดในการสร้างไฟล์ .tex');
    }
}
