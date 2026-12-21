import { ModalHandler } from './modal-handler.js';
// Removed static import of quizList here
import { fetchAllQuizData, categoryDetails as allCategoryDetails, getQuizzesList } from './data-manager.js';
import {
    EARTH_SCIENCE_BASIC_SYLLABUS,
    EARTH_SCIENCE_ADVANCE_SYLLABUS,
    PHYSICS_SYLLABUS,
    POSN_EARTH_SYLLABUS,

    POSN_ASTRO_SYLLABUS,
    REVIEW_SYLLABUS,
    subCategoryData
} from '../data/sub-category-data.js';
import { initializeGenerator } from './generator.js';

import { exportQuizToTxt } from './txt-exporter.js';
import { exportQuizToTex } from './tex-exporter.js';
import { escapeHtml } from './utils.js';
import { enhanceZoomableImages, enhanceScrollableMath } from './image-lightbox.js';


const CONFIG = {
    SEARCH_DEBOUNCE_MS: 300,
    MIN_SEARCH_LENGTH: 3,
    ZOOM_STEP: 10,
    MIN_ZOOM: 70,
    MAX_ZOOM: 150,
    DEFAULT_ZOOM: 100,
};

let currentQuizData = []; // Store the full data for the selected quiz to be rendered
let quizListCache = []; // Store fetched quizList
let activePreviewRequestId = 0; // Guard against out-of-order async responses

function buildSearchableText(item) {
    if (!item || typeof item !== 'object') return '';
    const choices = item.choices || item.options;
    const parts = [
        item.question,
        Array.isArray(choices) ? choices.join(' ') : '',
        item.explanation,
        item.scenarioTitle,
        item.scenarioDescription,
        Array.isArray(item.answer) ? item.answer.join(' ') : item.answer,
    ];
    return parts.filter(p => p !== undefined && p !== null).join(' ').replace(/<[^>]*>?/gm, ' ').toLowerCase();
}

/**
 * Populates the category filter dropdown with all unique sub-categories from all quizzes.
 */
async function populateCategoryFilter() {
    const categorySelector = document.getElementById('category-selector');
    if (!categorySelector) return;

    categorySelector.innerHTML = '<option>กำลังโหลดตัวเลือก...</option>';
    categorySelector.disabled = true;

    try {
        const fragment = document.createDocumentFragment();
        const defaultOption = new Option("-- ค้นหาจากทุกตัวชี้วัด/ผลการเรียนรู้ --", "");
        fragment.appendChild(defaultOption);

        // Helper to clean up the text for display in the dropdown
        const cleanText = (text) => text.replace(/^ว\s[\d\.]+\sม\.[\d\/]+\s/, '').replace(/^\d+\.\s/, '').trim();

        // Process Physics Syllabus
        Object.values(PHYSICS_SYLLABUS).forEach(grade => {
            grade.chapters.forEach(chapter => {
                if (chapter.learningOutcomes && chapter.learningOutcomes.length > 0) {
                    const optgroup = document.createElement('optgroup');
                    optgroup.label = `${grade.displayName} - ${chapter.title}`;
                    chapter.learningOutcomes.forEach(lo => {
                        optgroup.appendChild(new Option(cleanText(lo), lo));
                    });
                    fragment.appendChild(optgroup);
                }
            });
        });

        // Process Basic Earth Science Syllabus
        EARTH_SCIENCE_BASIC_SYLLABUS.units.forEach(unit => {
            unit.chapters.forEach(chapter => {
                if (chapter.learningOutcomes && chapter.learningOutcomes.length > 0) {
                    const optgroup = document.createElement('optgroup');
                    optgroup.label = `ว.โลกฯ (พื้นฐาน) - บทที่ ${chapter.chapterId}: ${chapter.title}`;
                    chapter.learningOutcomes.forEach(lo => {
                        optgroup.appendChild(new Option(cleanText(lo), lo));
                    });
                    fragment.appendChild(optgroup);
                }
            });
        });

        // Process Advanced Earth Science Syllabus
        EARTH_SCIENCE_ADVANCE_SYLLABUS.chapters.forEach(chapter => {
            if (chapter.specificTopics && chapter.specificTopics.length > 0) {
                const optgroup = document.createElement('optgroup');
                optgroup.label = `ว.โลกฯ (เพิ่มเติม) - ${chapter.title}`;
                chapter.specificTopics.forEach(topic => {
                    optgroup.appendChild(new Option(topic, topic));
                });
                fragment.appendChild(optgroup);
            }
        });

        // Process POSN Earth Syllabus
        const earthAndSpaceMap = subCategoryData.EarthAndSpace || {};
        POSN_EARTH_SYLLABUS.chapters.forEach(chapter => {
            const keyMatch = chapter.title.match(/\(([^)]+)\)/);
            const topics = keyMatch ? earthAndSpaceMap[keyMatch[1]] : null;
            if (Array.isArray(topics) && topics.length > 0) {
                const optgroup = document.createElement('optgroup');
                optgroup.label = `สอวน. วิทย์โลก - ${chapter.title}`;
                topics.forEach(topic => {
                    optgroup.appendChild(new Option(topic, topic));
                });
                fragment.appendChild(optgroup);
            }
        });

        // Process POSN Astro Syllabus
        const astroTopics = Array.isArray(subCategoryData.ASTRONOMY_POSN) ? subCategoryData.ASTRONOMY_POSN : [];
        const astroGroups = [
            { label: 'สอวน. ดาราศาสตร์ - ม.ต้น', filter: t => t.camps && t.camps.junior },
            { label: 'สอวน. ดาราศาสตร์ - ม.ปลาย', filter: t => t.camps && t.camps.senior },
        ];
        astroGroups.forEach(group => {
            const matchedTopics = astroTopics.filter(group.filter);
            if (matchedTopics.length > 0) {
                const optgroup = document.createElement('optgroup');
                optgroup.label = group.label;
                matchedTopics.forEach(entry => {
                    optgroup.appendChild(new Option(entry.topic, entry.topic));
                });
                fragment.appendChild(optgroup);
            }
        });

        categorySelector.innerHTML = ''; // Clear loading message
        categorySelector.appendChild(fragment);
        categorySelector.disabled = false;
    } catch (error) {
        console.error("Failed to populate category filter:", error);
        categorySelector.innerHTML = `<option value="">เกิดข้อผิดพลาด: ${escapeHtml(error.message)}</option>`;
    }
}

// Helper function to highlight keywords in a text without corrupting HTML tags/attributes
function highlightText(text, keyword) {
    // Coerce text to string to prevent errors if it's null, undefined, or a number.
    const textAsString = String(text ?? '');
    if (!keyword || !textAsString) {
        return textAsString;
    }
    // Escape special characters in the keyword for use in a regular expression
    const escapedKeyword = keyword.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = new RegExp(escapedKeyword, 'gi');
    return textAsString
        .split(/(<[^>]+>)/g)
        .map(part => (part.startsWith('<') ? part : part.replace(regex, (match) => `<mark class="bg-yellow-200 dark:bg-yellow-700 rounded">${match}</mark>`)))
        .join('');
}

// Helper function to create a single question element. This promotes reusability.
function createQuestionElement(item, displayIndex, keyword) {
    const showAnswers = document.getElementById('show-answers-toggle')?.checked;

    // Replace newline characters with <br> tags for proper HTML rendering
    const questionHtml = item.question ? highlightText(String(item.question).replace(/\n/g, '<br>'), keyword) : '';
    const explanationHtml = item.explanation ? highlightText(String(item.explanation).replace(/\n/g, '<br>'), keyword) : '';

    const questionDiv = document.createElement('div');
    // Add a unique ID for the jump-to-question feature
    questionDiv.id = `question-${displayIndex}`;
    // Add 'question-card' for PDF page breaks
    questionDiv.className = 'bg-white dark:bg-gray-800 shadow-md rounded-lg p-6 border border-gray-200 dark:border-gray-700 question-card';

    const questionHeader = document.createElement('h2');
    // Use flex to align title and button
    questionHeader.className = 'flex justify-between items-center text-xl font-bold text-gray-800 dark:text-gray-200 mb-3';

    const titleSpan = document.createElement('span');
    titleSpan.textContent = `ข้อที่ ${displayIndex}`;
    questionHeader.appendChild(titleSpan);

    // Create a container for buttons on the right
    const headerButtonsContainer = document.createElement('div');
    headerButtonsContainer.className = 'flex items-center gap-4';

    // Add "View Scenario" button if the question belongs to one.
    if (item.scenarioTitle) {
        const viewScenarioBtn = document.createElement('button');
        viewScenarioBtn.className = 'text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline focus:outline-none';
        viewScenarioBtn.textContent = 'ดูข้อมูลสถานการณ์';
        viewScenarioBtn.type = 'button';
        viewScenarioBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            window.showScenarioModal(item.scenarioTitle, item.scenarioDescription, e.currentTarget);
        });
        headerButtonsContainer.appendChild(viewScenarioBtn);
    }

    // Add "Inspect Data" button only on preview-data.html.
    const isDataPreviewPage = window.location.pathname.includes('preview-data');
    if (isDataPreviewPage) {
        const inspectBtn = document.createElement('button');
        inspectBtn.className = 'text-xs font-mono text-purple-600 dark:text-purple-400 hover:underline focus:outline-none';
        inspectBtn.textContent = '[Inspect Data]';
        inspectBtn.type = 'button';
        inspectBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            // The 'item' here is the full question object passed to createQuestionElement
            window.showDataInspectorModal(item, e.currentTarget);
        });
        headerButtonsContainer.appendChild(inspectBtn);
    }
    questionHeader.appendChild(headerButtonsContainer);

    questionDiv.appendChild(questionHeader);

    // NEW: Add syllabus info for Basic Earth Science and Physics quizzes
    const quizInfo = quizListCache.find(q => q.title === item.sourceQuizTitle);
    const categoryKey = quizInfo ? quizInfo.category : null;

    let standardInfo = '';
    let learningOutcomeInfo = '';

    if (item.subCategory && typeof item.subCategory === 'object') {
        const { main: mainCat, specific: specificCat } = item.subCategory;

        if (categoryKey === 'EarthSpaceScienceBasic') {
            for (const unit of EARTH_SCIENCE_BASIC_SYLLABUS.units) {
                const chapter = unit.chapters.find(ch => ch.title === mainCat);
                // For Basic Earth Science, the 'specific' field IS the learning outcome.
                if (chapter && Array.isArray(chapter.learningOutcomes) && chapter.learningOutcomes.includes(specificCat)) {
                    standardInfo = unit.standard;
                    // If a match is found, we can display the learning outcomes for that chapter.
                    // For simplicity, we'll display the first one as it's the most likely relevant one.
                    if (chapter.learningOutcomes && chapter.learningOutcomes.length > 0) {
                        const matchedOutcome = chapter.learningOutcomes.find(lo => lo === specificCat);
                        learningOutcomeInfo = matchedOutcome || chapter.learningOutcomes[0]; // Fallback to the first
                    }
                    break;
                }
            }
        } else if (categoryKey && categoryKey.startsWith('PhysicsM')) {
            const gradeKey = categoryKey.substring(categoryKey.length - 2).toLowerCase(); // 'm4', 'm5', 'm6'
            const physicsGradeSyllabus = PHYSICS_SYLLABUS[gradeKey];
            if (physicsGradeSyllabus) {
                const chapter = physicsGradeSyllabus.chapters.find(ch => ch.title === mainCat);
                if (chapter) {
                    // This part is correct for Physics, as specificCat IS the learning outcome.
                    const matchedOutcome = (chapter.learningOutcomes || []).find(lo => lo === specificCat);
                    if (matchedOutcome) {
                        learningOutcomeInfo = matchedOutcome;
                    }
                }
            }
        }
        // NEW: Handle EarthSpaceScienceAdvance
        else if (categoryKey === 'EarthSpaceScienceAdvance') {
            const chapter = EARTH_SCIENCE_ADVANCE_SYLLABUS.chapters.find(ch => ch.title === mainCat);
            // For advanced, we assume the 'specific' in the question data is a topic.
            // We will display the main topic as the "ผลการเรียนรู้" for context.
            if (chapter && Array.isArray(chapter.specificTopics) && chapter.specificTopics.includes(specificCat)) {
                // No "standard" in the advance syllabus, so we'll just show the topic.
                learningOutcomeInfo = specificCat;
            }
        }
        // NEW: Handle POSN Categories
        else if (categoryKey === 'PosnEarthScience' || categoryKey === 'POSNEarthScience' || categoryKey === 'ChallengePOSN') {
            const chapter = POSN_EARTH_SYLLABUS.chapters.find(ch => ch.title === mainCat);
            if (chapter) {
                standardInfo = "สอวน. วิทยาศาสตร์โลกและอวกาศ";
                learningOutcomeInfo = specificCat;
            }
        }
        else if (categoryKey === 'PosnAstroJunior' || categoryKey === 'PosnAstroSenior' || categoryKey === 'AstronomyPOSN' || categoryKey === 'POSNAstronomy') {
            const chapter = POSN_ASTRO_SYLLABUS.chapters.find(ch => ch.title === mainCat);
            if (chapter) {
                standardInfo = "สอวน. ดาราศาสตร์";
                learningOutcomeInfo = specificCat;
            }
        }
        else if (categoryKey === 'AstronomyReview') {
            const chapter = REVIEW_SYLLABUS.chapters.find(ch => ch.title === mainCat);
            if (chapter) {
                standardInfo = "ทบทวน";
                learningOutcomeInfo = specificCat;
            }
        }
    }

    if (standardInfo || learningOutcomeInfo) {
        const syllabusDiv = document.createElement('div');
        syllabusDiv.className = 'mt-3 mb-4 p-3 bg-gray-50 dark:bg-gray-700/50 border-l-4 border-gray-300 dark:border-gray-600 rounded-r-lg text-xs';
        let html = '<dl class="space-y-1">';
        if (standardInfo) {
            html += `<div class="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-2"><dt class="font-bold sm:w-28 flex-shrink-0 whitespace-nowrap">มาตรฐาน:</dt><dd class="text-gray-600 dark:text-gray-400">${standardInfo}</dd></div>`;
        }
        if (learningOutcomeInfo) {
            // Determine the correct label based on the category
            const label = (categoryKey === 'EarthSpaceScienceBasic') ? 'ตัวชี้วัด:' : 'ผลการเรียนรู้:';
            // Clean up prefixes for better readability
            const cleanedOutcome = learningOutcomeInfo.replace(/^ว\s[\d\.]+\sม\.[\d\/]+\s/, '').replace(/^\d+\.\s/, '').trim();
            html += `<div class="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-2"><dt class="font-bold sm:w-28 flex-shrink-0 whitespace-nowrap">${label}</dt><dd class="text-gray-600 dark:text-gray-400">${cleanedOutcome}</dd></div>`;
        }
        html += '</dl>';
        syllabusDiv.innerHTML = html;
        questionDiv.appendChild(syllabusDiv);
    }

    if (questionHtml) {
        const questionText = document.createElement('div');
        questionText.className = 'text-gray-800 dark:text-gray-300';
        questionText.innerHTML = questionHtml;
        questionDiv.appendChild(questionText);
    }

    const choices = item.choices || item.options; // Handle both 'choices' and 'options' property from data files
    if (choices && Array.isArray(choices)) {
        const choicesContainer = document.createElement('div');
        choicesContainer.className = 'pl-4 mt-4 space-y-2 text-gray-700 dark:text-gray-400';
        const thaiNumerals = ['ก', 'ข', 'ค', 'ง', 'จ', 'ฉ', 'ช', 'ซ'];

        choices.forEach((choice, index) => {
            const choiceWrapper = document.createElement('div');
            choiceWrapper.className = 'flex items-start gap-2';

            const numeralSpan = document.createElement('span');
            numeralSpan.className = 'font-semibold flex-shrink-0';
            numeralSpan.textContent = `${thaiNumerals[index] || (index + 1)}.`

            const choiceTextDiv = document.createElement('div');
            choiceTextDiv.innerHTML = highlightText(String(choice).replace(/\n/g, '<br>'), keyword);

            // Highlight the correct answer(s)
            if (showAnswers) {
                // Handle both single answer (string) and multiple answers (array)
                const isCorrect = Array.isArray(item.answer)
                    ? item.answer.includes(choice)
                    : choice === item.answer;

                if (isCorrect) {
                    choiceWrapper.classList.add('text-green-600', 'dark:text-green-400', 'font-bold');
                }
            }
            choiceWrapper.appendChild(numeralSpan);
            choiceWrapper.appendChild(choiceTextDiv);
            choicesContainer.appendChild(choiceWrapper);
        });
        questionDiv.appendChild(choicesContainer);
    } else if (item.type === 'fill-in-number' || item.answer !== undefined) {
        const answerContainer = document.createElement('div');
        answerContainer.className = 'mt-3 text-gray-700 dark:text-gray-300 font-semibold';
        if (showAnswers) {
            answerContainer.innerHTML = `<span class="inline-block px-3 py-1 bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300 rounded-lg border border-green-300 dark:border-green-700">คำตอบ: <span class="font-bold">${item.answer}</span> ${item.unit || ''}</span>`;
        } else {
            answerContainer.innerHTML = `<span class="text-sm text-gray-500 italic">(ข้อสอบแบบเติมคำตอบ${item.unit ? ' หน่วย: ' + item.unit : ''})</span>`;
        }
        questionDiv.appendChild(answerContainer);
    }
    // Add explanation section
    if (showAnswers && explanationHtml) {
        const explanationDiv = document.createElement('div');
        // Restore the visually appealing Flexbox layout.
        explanationDiv.className = 'mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 text-sm leading-relaxed flex flex-row items-baseline';

        const header = document.createElement('strong');
        header.className = 'font-bold text-md text-blue-600 dark:text-blue-400 mr-2 flex-shrink-0'; // flex-shrink-0 prevents the header from shrinking
        header.textContent = 'คำอธิบาย:';
        explanationDiv.appendChild(header);

        const content = document.createElement('span');
        content.innerHTML = explanationHtml;
        explanationDiv.appendChild(content);
        questionDiv.appendChild(explanationDiv);
    }

    // If the item has a source (from a global search), display it.
    if (item.sourceQuizTitle) {
        const sourceInfo = document.createElement('div');
        sourceInfo.className = 'mt-4 pt-3 border-t border-dashed border-gray-200 dark:border-gray-700 text-right text-xs text-gray-500 dark:text-gray-400';

        let subCategoryText = '';
        if (item.subCategory) {
            const subCat = item.subCategory;
            let subCatDisplay;
            if (typeof subCat === 'object' && subCat.main) {
                // If 'specific' is an array, join it. Otherwise, use it or fallback to main.
                subCatDisplay = Array.isArray(subCat.specific) ? subCat.specific.join(', ') : (subCat.specific || subCat.main);
            } else if (typeof subCat === 'string') {
                subCatDisplay = subCat;
            }

            if (subCatDisplay) {
                subCategoryText = `หมวดหมู่: <span class="font-semibold">${highlightText(subCatDisplay, keyword)}</span><br>`;
            }
        }
        sourceInfo.innerHTML = `${subCategoryText}จาก: <span class="font-semibold">${highlightText(String(item.sourceQuizTitle || ''), keyword)}</span>`;
        questionDiv.appendChild(sourceInfo);
    }

    return questionDiv;
}

/**
 * Finds all images within a given container element, applies modern styling,
 * and wraps them in a link to view the full-size image.
 * @param {HTMLElement} container The container to search for images within.
 */
function styleContainedImages(container) {
    container.querySelectorAll('img').forEach(img => {
        // Skip if the image is already wrapped/styled to prevent re-processing
        if (img.closest('.image-wrapper')) {
            return;
        }

        // Create a wrapper for centering, spacing, and adding a caption.
        const wrapper = document.createElement('div');
        wrapper.className = 'image-wrapper my-4 text-center';

        // Create a link to open the image in a new tab for a larger view.
        const link = document.createElement('a');
        link.href = img.src;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.title = 'คลิกเพื่อดูภาพขยาย';
        // The 'group' class allows the image to scale on link hover.
        link.className = 'inline-block group';

        // Apply Tailwind classes for styling the image.
        img.classList.add(
            'max-w-full', 'h-auto', 'rounded-lg', 'shadow-md', 'border',
            'border-gray-200', 'dark:border-gray-700',
            'transition-transform', 'duration-300', 'group-hover:scale-105', 'cursor-pointer'
        );

        // Replace the original image with the new structure: wrapper > link > img
        if (img.parentNode) {
            img.parentNode.replaceChild(wrapper, img);
        }
        link.appendChild(img);
        wrapper.appendChild(link);
    });
}

// Function to render quiz data
function renderQuizData() {
    const container = document.getElementById('preview-container');
    const searchInput = document.getElementById('search-input');
    const filterKeyword = searchInput.value.toLowerCase().trim();
    const countContainer = document.getElementById('question-count-container');
    const jumpContainer = document.getElementById('jump-to-question-container');
    const questionJumper = document.getElementById('question-jumper');

    container.innerHTML = '';
    if (countContainer) {
        countContainer.innerHTML = '';
    }
    if (jumpContainer) {
        jumpContainer.classList.add('hidden');
        questionJumper.innerHTML = '';
    }

    if (currentQuizData.length > 0) {
        // Use the pre-processed `searchableText` for much faster filtering.
        const filteredData = filterKeyword
            ? currentQuizData.filter(item => item.searchableText && item.searchableText.includes(filterKeyword))
            : currentQuizData;

        // Update the question count display
        if (countContainer) {
            const totalCount = currentQuizData.length;
            const foundCount = filteredData.length;

            if (filterKeyword) {
                countContainer.innerHTML = `พบ <span class="font-bold text-blue-600 dark:text-blue-400">${foundCount}</span> ข้อ จากทั้งหมด <span class="font-bold">${totalCount}</span> ข้อ`;
            } else {
                countContainer.innerHTML = `แสดงทั้งหมด <span class="font-bold">${totalCount}</span> ข้อ`;
            }
        }

        if (filteredData.length === 0) {
            container.innerHTML = `<div class="bg-yellow-100 dark:bg-yellow-900/50 border-l-4 border-yellow-500 text-yellow-700 dark:text-yellow-300 p-4 rounded-r-lg" role="alert">
                                       <p class="font-bold">ไม่พบผลลัพธ์</p>
                                       <p>ไม่พบคำถามที่ตรงกับคีย์เวิร์ด: <strong>"${escapeHtml(searchInput.value)}"</strong></p>
                                   </div>`;
            return;
        }

        // --- Group questions by scenario to wrap them in a single card ---
        const renderGroups = [];
        let currentScenarioGroup = null;

        filteredData.forEach(item => {
            if (item.scenarioTitle) {
                // This item belongs to a scenario.
                if (currentScenarioGroup && currentScenarioGroup.title === item.scenarioTitle) {
                    // It's the same scenario as the previous item, add the question to the current group.
                    currentScenarioGroup.questions.push(item);
                } else {
                    // It's a new scenario. Create a new group.
                    currentScenarioGroup = {
                        isScenario: true,
                        title: item.scenarioTitle,
                        description: item.scenarioDescription,
                        questions: [item]
                    };
                    renderGroups.push(currentScenarioGroup);
                }
            } else {
                // This is a standalone question.
                currentScenarioGroup = null; // Reset scenario tracking
                renderGroups.push({
                    isScenario: false,
                    questions: [item]
                });
            }
        });

        // --- Render the grouped data ---
        let questionDisplayCounter = 0;
        renderGroups.forEach(group => {
            if (group.isScenario) {
                // Create the main scenario card/wrapper
                const scenarioCard = document.createElement('div');
                // Add 'question-card' for PDF page breaks
                scenarioCard.className = 'mb-6 bg-blue-50 dark:bg-gray-800/60 rounded-xl border border-blue-200 dark:border-gray-700 shadow-md overflow-hidden question-card';

                // Create the clickable header for toggling
                const scenarioHeader = document.createElement('div');
                scenarioHeader.className = 'p-4 sm:p-6 flex justify-between items-start gap-4 cursor-pointer hover:bg-blue-100/50 dark:hover:bg-gray-700/50 transition-colors';

                const headerTextContainer = document.createElement('div');

                const scenarioTitleEl = document.createElement('h2');
                scenarioTitleEl.className = 'text-2xl font-bold text-blue-800 dark:text-blue-300 mb-3 font-kanit';
                scenarioTitleEl.innerHTML = highlightText(group.title, filterKeyword);
                headerTextContainer.appendChild(scenarioTitleEl);

                if (group.description) {
                    const scenarioDescEl = document.createElement('div');
                    // Using prose class for better text formatting from HTML content
                    scenarioDescEl.className = 'prose dark:prose-invert max-w-none text-gray-700 dark:text-gray-300 leading-relaxed';
                    scenarioDescEl.innerHTML = highlightText(group.description, filterKeyword);
                    headerTextContainer.appendChild(scenarioDescEl);
                }

                // Add source quiz title if available
                if (group.questions[0]?.sourceQuizTitle) {
                    const sourceTitleEl = document.createElement('p');
                    sourceTitleEl.className = 'text-sm text-gray-500 dark:text-gray-400 mt-2 italic';
                    sourceTitleEl.textContent = `(จากชุดข้อสอบ: ${group.questions[0].sourceQuizTitle})`;
                    headerTextContainer.appendChild(sourceTitleEl);
                }
                scenarioHeader.appendChild(headerTextContainer);

                // Add toggle icon
                const iconContainer = document.createElement('div');
                iconContainer.className = 'flex-shrink-0 pt-1';
                iconContainer.innerHTML = `<svg class="chevron-icon h-6 w-6 text-blue-600 dark:text-blue-400 transition-transform duration-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg>`; // Chevron-down icon
                scenarioHeader.appendChild(iconContainer);
                scenarioCard.appendChild(scenarioHeader);

                // Create a collapsible container for the questions
                const questionsContainer = document.createElement('div');
                questionsContainer.className = 'grid grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-in-out'; // Start collapsed
                const questionsInnerDiv = document.createElement('div');
                questionsInnerDiv.className = 'overflow-hidden space-y-6 px-4 sm:px-6 pb-6';
                group.questions.forEach(questionItem => {
                    questionDisplayCounter++;
                    const questionElement = createQuestionElement(questionItem, questionDisplayCounter, filterKeyword);
                    questionsInnerDiv.appendChild(questionElement);
                });
                questionsContainer.appendChild(questionsInnerDiv);
                scenarioCard.appendChild(questionsContainer);

                // Add toggle functionality
                scenarioHeader.addEventListener('click', () => {
                    const icon = scenarioHeader.querySelector('.chevron-icon');
                    // Check if the container is currently collapsed
                    const isCollapsed = questionsContainer.classList.contains('grid-rows-[0fr]');

                    // Toggle classes to expand/collapse the container with a smooth animation
                    questionsContainer.classList.toggle('grid-rows-[1fr]', isCollapsed);
                    questionsContainer.classList.toggle('grid-rows-[0fr]', !isCollapsed);

                    // Toggle the icon rotation to indicate state (points up when expanded)
                    icon.classList.toggle('rotate-180', isCollapsed);
                });

                container.appendChild(scenarioCard);
            } else {
                // It's a standalone question, just create and append it.
                const questionItem = group.questions[0];
                questionDisplayCounter++;
                const questionElement = createQuestionElement(questionItem, questionDisplayCounter, filterKeyword);
                container.appendChild(questionElement);
            }
        });

        // --- Final DOM adjustments ---
        // Correct image paths by iterating through the newly added DOM elements.
        // This is more robust than string replacement on raw HTML, ensuring all images
        // from questions, explanations, and scenarios are handled correctly.
        container.querySelectorAll('img[src^="../"]').forEach(img => {
            const currentSrc = img.getAttribute('src');
            // Change '../' to './' to make it relative to the root for preview.html
            img.src = currentSrc.replace('../', './');
        });

        // Apply consistent styling to all images within the rendered content.
        styleContainedImages(container);

        // --- Populate the jump-to-question dropdown AFTER rendering ---
        if (questionJumper && filteredData.length > 0) {
            questionJumper.innerHTML = '<option value="">-- ไปที่ข้อ --</option>'; // Add a default option

            filteredData.forEach((item, index) => {
                const displayIndex = index + 1;
                const option = document.createElement('option');
                option.value = `#question-${displayIndex}`;
                const questionText = (item.question || '').replace(/<[^>]*>?/gm, ''); // Strip HTML tags
                const truncatedText = questionText.length > 70 ? questionText.substring(0, 70) + '...' : questionText;
                option.textContent = `ข้อ ${displayIndex}: ${truncatedText}`;
                questionJumper.appendChild(option);
            });

            jumpContainer.classList.remove('hidden');
        }
        // Now that all HTML is in the DOM, render the math using KaTeX
        if (window.renderMathInElement) {
            renderMathInElement(container, {
                delimiters: [
                    { left: '$$', right: '$$', display: true },
                    { left: '$', right: '$', display: false },
                    { left: '\\(', right: '\\)', display: false },
                    { left: '\\[', right: '\\]', display: true }
                ],
                throwOnError: false
            });
        } else {
            console.warn("KaTeX auto-render script not loaded yet.");
        }
        enhanceScrollableMath(container);
        enhanceZoomableImages(container);

    } else if (document.getElementById('quiz-selector').value) {
        // This case handles when a script was selected but it was empty or invalid
        const quizSelector = document.getElementById('quiz-selector');
        const selectedQuizTitle = quizSelector.options[quizSelector.selectedIndex].text;
        container.innerHTML = `<div class="bg-yellow-100 dark:bg-yellow-900/50 border-l-4 border-yellow-500 text-yellow-700 dark:text-yellow-300 p-4 rounded-r-lg" role="alert">
                                   <p class="font-bold">ไม่พบข้อมูลคำถาม</p>
                                   <p>ไม่พบคำถามสำหรับชุดข้อสอบ: <strong>"${escapeHtml(selectedQuizTitle)}"</strong>. อาจเป็นเพราะข้อมูลยังไม่ถูกเพิ่มหรือมีข้อผิดพลาดในการจับคู่ชื่อชุดข้อสอบ</p>
                               </div>`;
    }
}

// Handler for global search across all quizzes
async function handleGlobalSearch() {
    const searchInput = document.getElementById('search-input');
    const container = document.getElementById('preview-container');
    const keyword = searchInput.value.trim();
    const categorySelector = document.getElementById('category-selector');
    const selectedCategory = categorySelector ? categorySelector.value : '';
    const countContainer = document.getElementById('question-count-container');

    if (countContainer) {
        countContainer.innerHTML = '';
    }

    if (keyword.length < CONFIG.MIN_SEARCH_LENGTH && !selectedCategory) {
        currentQuizData = []; // Clear previous results when search term is too short
        container.innerHTML = `<div class="bg-blue-100 dark:bg-blue-900/50 border-l-4 border-blue-500 text-blue-700 dark:text-blue-300 p-4 rounded-r-lg" role="alert">
                                   <p class="font-bold">ค้นหาในทุกชุดข้อสอบ</p>
                                   <p>กรุณาพิมพ์อย่างน้อย ${CONFIG.MIN_SEARCH_LENGTH} ตัวอักษรเพื่อเริ่มการค้นหา</p>
                               </div>`;
        return;
    }

    const requestId = ++activePreviewRequestId;

    container.innerHTML = `<div class="text-center p-8 text-gray-500 dark:text-gray-400">
                                <svg class="animate-spin h-8 w-8 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <p>กำลังค้นหาจากข้อสอบทั้งหมด...</p>
                            </div>`;
    try {
        const { allQuestions, scenarios } = await fetchAllQuizData();
        if (requestId !== activePreviewRequestId) return;
        if (countContainer) {
            countContainer.innerHTML = `กำลังค้นหาจากข้อสอบทั้งหมด <span class="font-bold">${allQuestions.length}</span> ข้อ...`;
        }

        let dataToProcess = allQuestions;

        // Filter by learning outcome FIRST, if one is selected
        if (selectedCategory) {
            const relevantTopics = new Set();

            // For some subjects like Physics, the learning outcome string is used directly as the specific topic.
            // So, we always add the selected item itself to the topics to check.
            relevantTopics.add(selectedCategory);

            // Now, search through all syllabi to find chapters that list the selected learning outcome.
            // If found, add all 'specificTopics' from that chapter to our set of relevant topics.
            const allChapters = [
                ...Object.values(PHYSICS_SYLLABUS).flatMap(grade => grade.chapters),
                ...EARTH_SCIENCE_BASIC_SYLLABUS.units.flatMap(unit => unit.chapters),
                ...EARTH_SCIENCE_ADVANCE_SYLLABUS.chapters
            ];

            for (const chapter of allChapters) {
                if (chapter.learningOutcomes && chapter.learningOutcomes.includes(selectedCategory)) {
                    // For Basic subjects, the learning outcome itself is the value we search for.
                    // Also, add any specific topics that might be linked to this learning outcome.
                    if (Array.isArray(chapter.specificTopics)) {
                        chapter.specificTopics.forEach(topic => relevantTopics.add(topic)); // Keep this for cross-linking
                    }
                }
            }

            // Finally, filter the questions. A question is a match if its 'specific' topic
            // (string or array) overlaps with our set of relevant topics.
            dataToProcess = dataToProcess.filter(item => {
                if (!item.subCategory || !item.subCategory.specific) return false;
                const specific = item.subCategory.specific;
                return Array.isArray(specific)
                    ? specific.some(s => relevantTopics.has(s))
                    : relevantTopics.has(specific);
            });
        }

        // Add scenario info back to each question item for easier rendering
        const allDataWithScenarios = dataToProcess.map(item => {
            if (item.scenarioId && scenarios.has(item.scenarioId)) {
                const scenario = scenarios.get(item.scenarioId);
                return { ...item, scenarioTitle: scenario.title, scenarioDescription: scenario.description };
            }
            return item;
        });

        currentQuizData = allDataWithScenarios;
        renderQuizData();
    } catch (error) {
        if (requestId !== activePreviewRequestId) return;
        console.error("Global search failed:", error);
        container.innerHTML = `<div class="bg-red-100 dark:bg-red-900/50 border-l-4 border-red-500 text-red-800 dark:text-red-200 p-4 rounded-r-lg" role="alert">
                                   <p class="font-bold">เกิดข้อผิดพลาดในการโหลดข้อมูล</p>
                                   <p>ไม่สามารถทำการค้นหาจากข้อสอบทั้งหมดได้ในขณะนี้</p>
                                   <p class="mt-2 text-xs text-gray-600 bg-gray-100 p-2 rounded border"><strong>Developer Info:</strong> ${escapeHtml(error.message)}</p>
                               </div>`;
    }
}

// Main execution
export async function initializePreviewPage() {
    quizListCache = await getQuizzesList();

    // Shared menu and scroll-to-top are already initialized by common-init.js in preview-loader.js.

    // Initialize the generator panel logic from its own module
    initializeGenerator();

    const scriptNameEl = document.getElementById('script-name');
    const container = document.getElementById('preview-container');
    const quizSelector = document.getElementById('quiz-selector');
    const searchInput = document.getElementById('search-input');
    const showAnswersToggle = document.getElementById('show-answers-toggle');
    const categorySelector = document.getElementById('category-selector');
    const questionJumper = document.getElementById('question-jumper');

    // --- Modal Setup ---
    const scenarioModal = new ModalHandler('scenario-modal');
    const modalTitle = document.getElementById('scenario-modal-title');
    const modalDescription = document.getElementById('scenario-modal-description');
    const dataInspectorModal = new ModalHandler('data-inspector-modal');
    const dataInspectorTextarea = document.getElementById('data-inspector-content');
    const dataInspectorSaveBtn = document.getElementById('data-inspector-save-btn');
    const dataInspectorCopyBtn = document.getElementById('data-inspector-copy-btn');
    const dataInspectorFeedback = document.getElementById('data-inspector-feedback');
    const exportTxtBtn = document.getElementById('export-txt-btn');
    const exportTxtKeyBtn = document.getElementById('export-txt-key-btn');   // New
    const exportTexBtn = document.getElementById('export-tex-btn');
    const exportTexKeyBtn = document.getElementById('export-tex-key-btn');
    const isTeacherPreviewDataPage = Boolean(document.getElementById('preview-data-shell'));

    let currentlyInspectedItem = null; // To hold a reference to the object being edited

    // --- TXT Export (synchronous — no loading modal lock) ---
    function getExportContext() {
        const selectedOption = quizSelector.options[quizSelector.selectedIndex];
        const hasSelectedQuiz = Boolean(selectedOption && selectedOption.value);
        const quizTitle = hasSelectedQuiz ? selectedOption.text : 'ผลการค้นหาข้อสอบ';
        const quizId = hasSelectedQuiz ? selectedOption.value.replace('-data.js', '') : 'search-results';
        const quizInfo = hasSelectedQuiz ? quizListCache.find(q => q.id === quizId) : null;
        const category = quizInfo ? quizInfo.category : null;
        return { quizId, quizTitle, category };
    }

    function handleTxtExport(includeKey) {
        const allowKey = Boolean(includeKey && isTeacherPreviewDataPage);
        const { quizId, quizTitle, category } = getExportContext();

        if (currentQuizData.length === 0) {
            alert('ไม่มีข้อมูลคำถามให้ส่งออก');
            return;
        }

        try {
            exportQuizToTxt({
                id: quizId,
                title: quizTitle,
                questions: currentQuizData,
                category: category
            }, allowKey);
        } catch (error) {
            console.error("Error during TXT export:", error);
            alert('เกิดข้อผิดพลาดระหว่างการส่งออกไฟล์ TXT');
        }
    }

    function handleTexExport(includeSolutions) {
        const allowSolutions = Boolean(includeSolutions && isTeacherPreviewDataPage);
        const { quizId, quizTitle, category } = getExportContext();

        if (currentQuizData.length === 0) {
            alert('ไม่มีข้อมูลคำถามให้ส่งออก');
            return;
        }

        try {
            exportQuizToTex({
                id: quizId,
                title: quizTitle,
                questions: currentQuizData,
                category: category
            }, allowSolutions);
        } catch (error) {
            console.error("Error during TEX export:", error);
            alert('เกิดข้อผิดพลาดระหว่างการส่งออกไฟล์ .tex');
        }
    }

    if (exportTxtBtn) {
        exportTxtBtn.addEventListener('click', () => handleTxtExport(false));
    }

    if (exportTxtKeyBtn) {
        exportTxtKeyBtn.addEventListener('click', () => handleTxtExport(true));
    }

    if (exportTexBtn) {
        exportTexBtn.addEventListener('click', () => handleTexExport(false));
    }

    if (exportTexKeyBtn) {
        exportTexKeyBtn.addEventListener('click', () => handleTexExport(true));
    }

    // Zoom functionality
    const zoomInBtn = document.getElementById('zoom-in-btn');
    const zoomOutBtn = document.getElementById('zoom-out-btn');
    const zoomResetBtn = document.getElementById('zoom-reset-btn');
    const zoomLevelDisplay = document.getElementById('zoom-level-display');
    let currentZoomLevel = CONFIG.DEFAULT_ZOOM; // in percent

    function applyZoom() {
        // 100% zoom corresponds to 1rem font size for the container.
        container.style.fontSize = `${currentZoomLevel / 100}rem`;
        zoomLevelDisplay.textContent = `${currentZoomLevel}%`;
        zoomInBtn.disabled = currentZoomLevel >= CONFIG.MAX_ZOOM;
        zoomOutBtn.disabled = currentZoomLevel <= CONFIG.MIN_ZOOM;
    }

    zoomInBtn.addEventListener('click', () => { if (currentZoomLevel < CONFIG.MAX_ZOOM) { currentZoomLevel += CONFIG.ZOOM_STEP; applyZoom(); } });
    zoomOutBtn.addEventListener('click', () => { if (currentZoomLevel > CONFIG.MIN_ZOOM) { currentZoomLevel -= CONFIG.ZOOM_STEP; applyZoom(); } });
    zoomResetBtn.addEventListener('click', () => { currentZoomLevel = CONFIG.DEFAULT_ZOOM; applyZoom(); });
    applyZoom(); // Set initial state

    // --- Jump to Question Functionality ---
    if (questionJumper) {
        questionJumper.addEventListener('change', (event) => {
            const targetId = event.target.value;
            if (!targetId) return;

            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                // Expand any collapsed parent scenario card before scrolling
                const collapsedContainer = targetElement.closest('.grid-rows-\\[0fr\\]');
                if (collapsedContainer) {
                    collapsedContainer.classList.remove('grid-rows-[0fr]');
                    collapsedContainer.classList.add('grid-rows-[1fr]');
                    const scenarioIcon = collapsedContainer.parentElement?.querySelector('.chevron-icon');
                    if (scenarioIcon) scenarioIcon.classList.add('rotate-180');
                }
                targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });

                // Add a temporary highlight effect for better user feedback
                targetElement.classList.add('ring-2', 'ring-offset-2', 'ring-blue-500', 'dark:ring-offset-gray-800', 'transition-all', 'duration-300');
                setTimeout(() => {
                    targetElement.classList.remove('ring-2', 'ring-offset-2', 'ring-blue-500', 'dark:ring-offset-gray-800');
                }, 2500);
            }
        });
    }

    // --- Show/Hide Answers Toggle Functionality ---
    if (showAnswersToggle) {
        // Set default state: ON for preview-data.html, OFF for preview.html
        const isReviewerView = window.location.pathname.includes('preview-data');
        showAnswersToggle.checked = isReviewerView;

        // Add event listener to re-render the quiz when the toggle state changes
        showAnswersToggle.addEventListener('change', () => {
            // Re-render the currently displayed data with the new answer visibility
            renderQuizData();
        });
    }

    // Populate the new category filter dropdown
    populateCategoryFilter();

    // Helper function to calculate a numeric sort key based on chapter, set, and exam type
    function getQuizSortKey(quiz) {
        const id = (quiz.id || '').toLowerCase();
        const title = (quiz.title || '').toLowerCase();
        const subCat = (quiz.subCategory || '').toLowerCase();

        // 1. Chapter matching in ID (e.g. phy_m4_ch2-3, ess_basic_m6_ch10-2, ess_adv_m6_ch14-5)
        let chMatch = id.match(/ch(\d+)[-_]?(\d+)?/);
        if (chMatch) {
            const mainCh = parseInt(chMatch[1], 10);
            const subCh = chMatch[2] ? parseInt(chMatch[2], 10) : 0;
            return mainCh * 100 + subCh;
        }

        // 2. Midterm exams
        if (id.includes('mid') || title.includes('กลางภาค')) {
            let mMatch = id.match(/mid(\d+)?[-_]?exam[-_]?(\d+)?/) || id.match(/mid(\d+)/);
            let num = mMatch && mMatch[1] ? parseInt(mMatch[1], 10) : 1;
            let sub = mMatch && mMatch[2] ? parseInt(mMatch[2], 10) : 1;
            return 8000 + num * 10 + sub;
        }

        // 3. Final exams
        if (id.includes('final') || title.includes('ปลายภาค')) {
            let fMatch = id.match(/final(\d+)?[-_]?exam[-_]?(\d+)?/) || id.match(/final(\d+)/);
            let num = fMatch && fMatch[1] ? parseInt(fMatch[1], 10) : 1;
            let sub = fMatch && fMatch[2] ? parseInt(fMatch[2], 10) : 1;
            return 9000 + num * 10 + sub;
        }

        // 4. Review quizzes
        if (id.includes('review') || title.includes('ทบทวน')) {
            let setMatch = title.match(/ชุดที่\s*(\d+)/) || id.match(/(\d+)/);
            let setNum = setMatch ? parseInt(setMatch[1], 10) : 0;
            return 9500 + setNum;
        }

        // 5. Trailing digits matching for numbered sets (e.g. adv_astro10, senior3, ES12, ESr5)
        let numMatch = id.match(/([a-z_]+?)(\d+)/i);
        if (numMatch) {
            const prefix = numMatch[1];
            const num = parseInt(numMatch[2], 10);
            let typeWeight = 5000;
            if (prefix.includes('junior')) typeWeight = 1000;
            else if (prefix.includes('senior')) typeWeight = 2000;
            else if (prefix.includes('esr')) typeWeight = 3000;
            else if (prefix.includes('es')) typeWeight = 4000;
            else if (prefix.includes('adv_astro')) typeWeight = 6000;
            else if (prefix.includes('adv_geo')) typeWeight = 6500;
            else if (prefix.includes('adv_ocean')) typeWeight = 7000;
            else if (prefix.includes('adv_meteo')) typeWeight = 7500;

            return typeWeight + num;
        }

        // 6. SubCategory matching "บทที่ X"
        let subCatMatch = subCat.match(/บทที่\s*(\d+)/);
        if (subCatMatch) {
            let setMatch = title.match(/ชุดที่\s*(\d+)/);
            let setNum = setMatch ? parseInt(setMatch[1], 10) : 0;
            return parseInt(subCatMatch[1], 10) * 100 + setNum;
        }

        return 9999;
    }

    // Helper to format option display text with chapter badges for easy scanning
    function formatQuizOptionTitle(quiz) {
        let prefix = '';
        const id = (quiz.id || '').toLowerCase();
        const title = quiz.title || '';
        const subCat = quiz.subCategory || '';

        if (subCat.includes('บทที่')) {
            const match = subCat.match(/(บทที่\s*\d+)/);
            if (match) {
                prefix = `[${match[1]}] `;
            }
        } else if (id.includes('mid') || title.includes('กลางภาค')) {
            prefix = '[กลางภาค] ';
        } else if (id.includes('final') || title.includes('ปลายภาค')) {
            prefix = '[ปลายภาค] ';
        } else if (id.includes('review') || title.includes('ทบทวน')) {
            prefix = '[ทบทวน] ';
        }

        if (prefix && !title.startsWith('[') && !title.startsWith(prefix.trim())) {
            return `${prefix}${title}`;
        }
        return title;
    }

    // Populate dropdown from quizListCache with categories
    if (Array.isArray(quizListCache) && quizListCache.length > 0) {
        // Group quizzes by category
        const groupedQuizzes = quizListCache.reduce((acc, quiz) => {
            const category = quiz.category || 'อื่น ๆ'; // Use a default category if none is specified
            if (!acc[category]) {
                acc[category] = [];
            }
            acc[category].push(quiz);
            return acc;
        }, {});

        // Sort quizzes within each group by chapter number & curriculum order
        Object.keys(groupedQuizzes).forEach(categoryKey => {
            groupedQuizzes[categoryKey].sort((a, b) => getQuizSortKey(a) - getQuizSortKey(b));
        });

        // Create optgroups and options, ensuring a consistent order that matches main.js
        const sortedCategoryKeys = Object.keys(groupedQuizzes).sort((a, b) => {
            // --- Custom Sort Logic: Force 'AstronomyReview' to be first ---
            if (a === 'AstronomyReview' && b !== 'AstronomyReview') return -1;
            if (a !== 'AstronomyReview' && b === 'AstronomyReview') return 1;

            // --- Default Sort Logic: Use the 'order' property from data-manager ---
            const orderA = allCategoryDetails[a]?.order || 99;
            const orderB = allCategoryDetails[b]?.order || 99;
            return orderA - orderB;
        });

        const suggestionsDatalist = document.getElementById('quiz-suggestions-list');
        if (suggestionsDatalist) {
            suggestionsDatalist.innerHTML = '';
            // Create suggestions for each quiz sorted by chapter
            quizListCache.forEach(quiz => {
                const opt = document.createElement('option');
                opt.value = formatQuizOptionTitle(quiz);
                suggestionsDatalist.appendChild(opt);
            });
        }

        sortedCategoryKeys.forEach(categoryKey => {
            const optgroup = document.createElement('optgroup');
            // Use the display title from the imported allCategoryDetails, or the key itself as a fallback
            optgroup.label = allCategoryDetails[categoryKey]?.title || categoryKey;

            groupedQuizzes[categoryKey].forEach(quiz => {
                const option = document.createElement('option');
                option.value = `${quiz.id}-data.js`;
                option.textContent = formatQuizOptionTitle(quiz);
                optgroup.appendChild(option);
            });

            quizSelector.appendChild(optgroup);
        });
    }

    async function loadAndRenderQuiz(scriptName) {
        searchInput.value = ''; // Clear search on new quiz selection
        currentQuizData = []; // Clear old data
        const countContainer = document.getElementById('question-count-container');
        if (countContainer) countContainer.innerHTML = '';

        if (!scriptName) {
            scriptNameEl.textContent = 'ไม่ได้ระบุไฟล์สคริปต์';
            container.innerHTML = `<div class="bg-blue-100 dark:bg-blue-900/50 border-l-4 border-blue-500 text-blue-700 dark:text-blue-300 p-4 rounded-r-lg" role="alert">
                                   <p class="font-bold">คำแนะนำ</p>
                                   <p>โปรดเลือกชุดข้อสอบจากเมนูด้านบน หรือใช้ช่องค้นหาเพื่อค้นจากข้อสอบทั้งหมด</p>
                               </div>`;
            return;
        }

        const requestId = ++activePreviewRequestId;
        container.innerHTML = `<div class="text-center p-8 text-gray-500 dark:text-gray-400">
                                    <svg class="animate-spin h-8 w-8 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    <p>กำลังโหลดข้อมูล...</p>
                                </div>`;

        try {
            // Use the centralized data manager to fetch all questions
            const { allQuestions, scenarios } = await fetchAllQuizData();
            if (requestId !== activePreviewRequestId) return;
            const quizId = scriptName.replace('-data.js', '').replace(/\\/g, '/'); // Normalize path separators
            const quizInfo = quizListCache.find(q => q.id === quizId);
            const quizTitle = quizInfo?.title; // Use optional chaining for safety

            if (!quizTitle) {
                throw new Error(`Quiz info not found for ID: ${quizId}`);
            }

            // Filter the questions for the selected quiz
            const flattenedData = allQuestions.filter(q => q.sourceQuizTitle === quizTitle);

            // Add scenario info back to each question item for easier rendering
            const dataWithScenarios = flattenedData.map(item => {
                if (item.scenarioId && scenarios.has(item.scenarioId)) {
                    const scenario = scenarios.get(item.scenarioId);
                    return { ...item, scenarioTitle: scenario.title, scenarioDescription: scenario.description };
                }
                return item;
            });

            // Use the data with scenarios directly. Path correction will happen after rendering.
            currentQuizData = dataWithScenarios;
            renderQuizData();
        } catch (error) {
            if (requestId !== activePreviewRequestId) return;
            console.error(`Failed to load or render quiz ${scriptName}:`, error);
            container.innerHTML = `<div class="bg-red-100 dark:bg-red-900/50 border-l-4 border-red-500 text-red-700 dark:text-red-300 p-4" role="alert">
                                       <p class="font-bold">เกิดข้อผิดพลาด</p>
                                       <p>ไม่สามารถโหลดข้อมูลสำหรับชุดข้อสอบ <strong>${escapeHtml(scriptName)}</strong> ได้. (${escapeHtml(error.message)})</p>
                                   </div>`;
        }
    }

    // --- Quiz Search Input & Auto-Suggest Event Listener ---
    const quizSearchInput = document.getElementById('quiz-search-input');
    if (quizSearchInput) {
        quizSearchInput.addEventListener('input', (e) => {
            const query = e.target.value.trim().toLowerCase();

            // Check for match with any quiz title, formatted title, or id
            const matchedQuiz = quizListCache.find(q => {
                const formatted = formatQuizOptionTitle(q).toLowerCase();
                const title = (q.title || '').toLowerCase();
                const id = (q.id || '').toLowerCase();
                return query.length >= 3 && (formatted === query || title === query || id === query || `${id}-data.js` === query);
            });

            if (matchedQuiz) {
                const targetScript = `${matchedQuiz.id}-data.js`;
                quizSelector.value = targetScript;
                if (categorySelector) categorySelector.value = '';
                const url = new URL(window.location);
                url.searchParams.set('script', targetScript);
                window.history.pushState({}, '', url);
                loadAndRenderQuiz(targetScript);
            } else if (query.length > 0) {
                // Filter the select dropdown options in real-time
                const selectOptions = quizSelector.querySelectorAll('option');
                selectOptions.forEach(opt => {
                    if (!opt.value) return; // keep default placeholder
                    const text = opt.textContent.toLowerCase();
                    const val = opt.value.toLowerCase();
                    if (text.includes(query) || val.includes(query)) {
                        opt.style.display = '';
                    } else {
                        opt.style.display = 'none';
                    }
                });
            } else {
                // Reset options visibility if query cleared
                const selectOptions = quizSelector.querySelectorAll('option');
                selectOptions.forEach(opt => opt.style.display = '');
            }
        });
    }

    // --- New Event Listener & Initial Load Logic ---
    let debounceTimer;
    searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            if (quizSelector.value) {
                // A quiz is selected, filter within it
                renderQuizData();
            } else {
                // No quiz selected, perform global search
                handleGlobalSearch();
            }
        }, CONFIG.SEARCH_DEBOUNCE_MS);
    });

    if (categorySelector) {
        categorySelector.addEventListener('change', () => {
            // Selecting a category implies a global search.
            if (quizSelector.value) {
                quizSelector.value = ''; // Clear the specific quiz selection
            }
            if (quizSearchInput) quizSearchInput.value = '';
            // We don't need to clear the search input, they can be combined.
            handleGlobalSearch(); // Trigger a new global search with the category filter
        });
    }

    quizSelector.addEventListener('change', (event) => {
        const selectedScript = event.target.value;
        const url = new URL(window.location);
        if (selectedScript) {
            if (categorySelector) categorySelector.value = ''; // Reset category dropdown
            const quizInfo = quizListCache.find(q => `${q.id}-data.js` === selectedScript);
            if (quizInfo && quizSearchInput) {
                quizSearchInput.value = formatQuizOptionTitle(quizInfo);
            }
            url.searchParams.set('script', selectedScript);
            window.history.pushState({}, '', url);
            loadAndRenderQuiz(selectedScript);
        } else {
            url.searchParams.delete('script');
            window.history.pushState({}, '', url);
            currentQuizData = [];
            searchInput.value = '';
            if (quizSearchInput) quizSearchInput.value = '';
            handleGlobalSearch();
        }
    });

    const params = new URLSearchParams(window.location.search);
    const scriptNameFromUrl = params.get('script');

    if (scriptNameFromUrl) {
        quizSelector.value = scriptNameFromUrl;
        loadAndRenderQuiz(scriptNameFromUrl);
    } else {
        quizSelector.value = '';
        handleGlobalSearch();
    }

    // --- Global Scenario Modal Function ---
    // Make it globally accessible for createQuestionElement to use.
    window.showScenarioModal = (title, description, triggerElement) => {
        modalTitle.innerHTML = title || 'ข้อมูลสถานการณ์';
        modalDescription.innerHTML = description || 'ไม่มีคำอธิบาย';
        modalDescription.querySelectorAll('img[src^="../"]').forEach(img => {
            const currentSrc = img.getAttribute('src');
            img.src = currentSrc.replace('../', './');
        });
        if (window.renderMathInElement) {
            renderMathInElement(modalDescription, {
                delimiters: [
                    { left: '$$', right: '$$', display: true },
                    { left: '$', right: '$', display: false },
                    { left: '\\(', right: '\\)', display: false },
                    { left: '\\[', right: '\\]', display: true }
                ],
                throwOnError: false
            });
        }
        scenarioModal.open(triggerElement);
    };

    // Make the data inspector modal function globally accessible.
    window.showDataInspectorModal = (data, triggerElement) => {
        if (dataInspectorTextarea) {
            currentlyInspectedItem = data; // Store reference to the original object
            // Pretty-print the JSON data for readability.
            dataInspectorTextarea.value = JSON.stringify(data, null, 2);
            if (dataInspectorFeedback) dataInspectorFeedback.innerHTML = ''; // Clear old feedback
        }
        // We don't need to check for a syntax highlighter, just display the text.
        dataInspectorModal.open(triggerElement);
    };

    // --- Data Inspector Modal Listeners ---
    if (dataInspectorSaveBtn) {
        dataInspectorSaveBtn.addEventListener('click', () => {
            if (!currentlyInspectedItem || !dataInspectorTextarea) return;

            try {
                const newQuestionData = JSON.parse(dataInspectorTextarea.value);

                // Find the index of the original object in the main data array
                const index = currentQuizData.findIndex(q => q === currentlyInspectedItem);

                if (index > -1) {
                    newQuestionData.searchableText = buildSearchableText(newQuestionData);
                    currentQuizData[index] = newQuestionData; // Replace the old object with the new one
                    currentlyInspectedItem = newQuestionData; // Update the reference

                    if (dataInspectorFeedback) {
                        dataInspectorFeedback.innerHTML = `<span class="text-green-500">บันทึกข้อมูลสำเร็จ! กำลังรีเฟรช...</span>`;
                    }

                    setTimeout(() => {
                        dataInspectorModal.close();
                        renderQuizData(); // Re-render the entire list to reflect changes
                    }, 800);

                } else {
                    throw new Error("ไม่พบข้อมูลคำถามเดิมในชุดข้อมูลปัจจุบัน");
                }
            } catch (error) {
                console.error("JSON Parse Error:", error);
                if (dataInspectorFeedback) {
                    dataInspectorFeedback.innerHTML = `<span class="text-red-500">ข้อผิดพลาด: รูปแบบ JSON ไม่ถูกต้อง. (${escapeHtml(error.message)})</span>`;
                }
            }
        });
    }

    if (dataInspectorCopyBtn) {
        dataInspectorCopyBtn.addEventListener('click', () => {
            if (!dataInspectorTextarea) return;
            navigator.clipboard.writeText(dataInspectorTextarea.value).then(() => {
                if (dataInspectorFeedback) {
                    dataInspectorFeedback.innerHTML = `<span class="text-blue-500">คัดลอกข้อมูลไปยังคลิปบอร์ดแล้ว!</span>`;
                    setTimeout(() => {
                        if (dataInspectorFeedback.innerHTML.includes('คัดลอก')) {
                            dataInspectorFeedback.innerHTML = '';
                        }
                    }, 2000);
                }
            }).catch(err => {
                console.error('Failed to copy text: ', err);
                if (dataInspectorFeedback) {
                    dataInspectorFeedback.innerHTML = `<span class="text-red-500">ไม่สามารถคัดลอกได้</span>`;
                }
            });
        });
    }

}
