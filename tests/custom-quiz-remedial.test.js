import { describe, it, expect, vi } from 'vitest';
import { quizItems as ch4RemedialItems } from '../data/phy_m4/phy_m4_ch4-re1-data.js';
import { quizItems as ch5RemedialItems } from '../data/phy_m4/phy_m4_ch5-re1-data.js';
import { quizItems as ch5Remedial2Items } from '../data/phy_m4/phy_m4_ch5-re2-data.js';
import { quizItems as ch5Remedial3Items } from '../data/phy_m4/phy_m4_ch5-re3-data.js';
import { quizItems as posnAstroM2MidtermRemedialItems } from '../data/posn_astro/junior_midterm_m2-re1-data.js';
import {
  buildGroupedQuizData,
  getRemedialBucketKey,
  selectBalancedRemedialQuestions,
  selectHybridRemedialQuestions,
} from '../scripts/custom-quiz-handler.js';
import { evaluateRemedialStatus } from '../scripts/data-manager.js';

vi.mock('../scripts/modal-handler.js', () => ({ ModalHandler: vi.fn() }));
vi.mock('../scripts/data-manager.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    fetchAllQuizData: vi.fn(),
    getQuizProgress: vi.fn(),
    categoryDetails: {},
  };
});
vi.mock('../scripts/syllabus-manager.js', () => ({ getSyllabusForCategory: vi.fn() }));
vi.mock('../scripts/auth-manager.js', () => ({ authManager: { currentUser: null, waitForAuthReady: vi.fn() } }));
vi.mock('../scripts/toast.js', () => ({ showToast: vi.fn() }));

describe('Remedial Mode & Chapter 4 Remedial Dataset', () => {
  it('should contain 60 unique fill-in-number questions evenly split across the 4 Chapter 4 topics', () => {
    expect(ch4RemedialItems).toHaveLength(60);

    const countsByTopic = new Map();
    const seenQuestions = new Set();

    for (const q of ch4RemedialItems) {
      expect(q.type).toBe('fill-in-number');
      expect(typeof q.answer).toBe('number');
      expect(Number.isNaN(q.answer)).toBe(false);
      expect(q.subCategory?.main).toBe('บทที่ 4: สมดุลกล');
      expect(q.remedialTopic).toBeTruthy();

      expect(seenQuestions.has(q.question)).toBe(false);
      seenQuestions.add(q.question);

      countsByTopic.set(q.remedialTopic, (countsByTopic.get(q.remedialTopic) || 0) + 1);
    }

    expect(countsByTopic.get('สมดุลต่อการเลื่อนที่')).toBe(15);
    expect(countsByTopic.get('สมดุลต่อการหมุน')).toBe(15);
    expect(countsByTopic.get('เสถียรภาพของวัตถุ')).toBe(15);
    expect(countsByTopic.get('จุดศูนย์กลางมวลและศูนย์ถ่วง (CM/CG)')).toBe(15);
  });

  it('should restrict fillIn buckets to fill-in/fill-in-number questions and exclude calculation MCQs', () => {
    const sampleQuestions = [
      {
        type: 'question',
        choiceType: 'calculation',
        question: 'MCQ calculation only',
        sourceQuizCategory: 'PhysicsM4',
        subCategory: { main: 'บทที่ 4: สมดุลกล', specific: 'LO_8' },
      },
      {
        type: 'fill-in-number',
        question: 'Fill-in number question',
        sourceQuizCategory: 'PhysicsM4',
        subCategory: { main: 'บทที่ 4: สมดุลกล', specific: 'LO_8' },
      },
      {
        type: 'fill-in',
        question: 'Fill-in text question',
        sourceQuizCategory: 'PhysicsM4',
        subCategory: { main: 'บทที่ 4: สมดุลกล', specific: 'LO_9' },
      },
    ];

    const grouped = buildGroupedQuizData(sampleQuestions);
    const ch4 = grouped.PhysicsM4['บทที่ 4: สมดุลกล'];

    expect(ch4['LO_8'].calculation).toHaveLength(2);
    expect(ch4['LO_8'].fillIn).toHaveLength(1);
    expect(ch4['LO_8'].fillIn[0].question).toBe('Fill-in number question');
    expect(ch4['LO_9'].fillIn).toHaveLength(1);
  });

  it('should always sample all 4 Chapter 4 sub-topics with counts [1, 1, 1, 2] across 100 runs', () => {
    const taggedQuestions = ch4RemedialItems.map((q) => ({
      ...q,
      sourceQuizCategory: 'PhysicsM4',
    }));

    // Also include a calculation MCQ in the same chapter to ensure it is never selected
    const mcqTrap = {
      type: 'question',
      choiceType: 'calculation',
      question: 'Should never appear in remedial',
      sourceQuizCategory: 'PhysicsM4',
      subCategory: { main: 'บทที่ 4: สมดุลกล', specific: 'ซ่อมบทที่ 4 ครั้งที่ 1' },
    };

    const grouped = buildGroupedQuizData([...taggedQuestions, mcqTrap]);
    const selectedChapters = new Set(['PhysicsM4___บทที่ 4: สมดุลกล']);
    const selectedTopics = new Set();

    for (let run = 0; run < 100; run++) {
      const { chosen, totalAvailable, bucketCount } = selectBalancedRemedialQuestions(
        grouped,
        selectedChapters,
        selectedTopics,
        5
      );

      expect(totalAvailable).toBe(60);
      expect(bucketCount).toBe(4);
      expect(chosen).toHaveLength(5);

      const perBucket = new Map();
      const uniqueChosen = new Set();
      for (const q of chosen) {
        expect(['fill-in-number', 'fill-in']).toContain(q.type);
        expect(uniqueChosen.has(q.question)).toBe(false);
        uniqueChosen.add(q.question);

        const bucket = getRemedialBucketKey(q, 'PhysicsM4', 'บทที่ 4: สมดุลกล', 'ซ่อมบทที่ 4 ครั้งที่ 1');
        perBucket.set(bucket, (perBucket.get(bucket) || 0) + 1);
      }

      expect(perBucket.size).toBe(4);
      expect(Array.from(perBucket.values()).sort()).toEqual([1, 1, 1, 2]);
    }
  });
});

describe('Chapter 5 Remedial Dataset', () => {
  it('should contain 60 unique fill-in-number questions evenly split across the 4 Chapter 5 topics', () => {
    expect(ch5RemedialItems).toHaveLength(60);

    const countsByTopic = new Map();
    const seenQuestions = new Set();

    for (const q of ch5RemedialItems) {
      expect(q.type).toBe('fill-in-number');
      expect(typeof q.answer).toBe('number');
      expect(Number.isFinite(q.answer)).toBe(true);
      expect(q.subCategory?.main).toBe('บทที่ 5: งานและพลังงาน');
      expect(q.subCategory?.specific).toBe('ซ่อมบทที่ 5 ครั้งที่ 1');
      expect(q.remedialTopic).toBeTruthy();

      expect(seenQuestions.has(q.question)).toBe(false);
      seenQuestions.add(q.question);

      countsByTopic.set(q.remedialTopic, (countsByTopic.get(q.remedialTopic) || 0) + 1);
    }

    expect(countsByTopic.get('งานของแรงคงตัวและงานจากกราฟ')).toBe(15);
    expect(countsByTopic.get('กำลังและประสิทธิภาพ')).toBe(15);
    expect(countsByTopic.get('พลังงานจลน์')).toBe(15);
    expect(countsByTopic.get('กฎงาน-พลังงานจลน์')).toBe(15);
  });

  it('should always sample all 4 Chapter 5 sub-topics with counts [1, 1, 1, 2] across 100 runs', () => {
    const taggedQuestions = ch5RemedialItems.map((q) => ({
      ...q,
      sourceQuizCategory: 'PhysicsM4',
    }));

    const grouped = buildGroupedQuizData(taggedQuestions);
    const selectedChapters = new Set();
    const selectedTopics = new Set(['PhysicsM4___บทที่ 5: งานและพลังงาน___ซ่อมบทที่ 5 ครั้งที่ 1']);

    for (let run = 0; run < 100; run++) {
      const { chosen, totalAvailable, bucketCount } = selectBalancedRemedialQuestions(
        grouped,
        selectedChapters,
        selectedTopics,
        5
      );

      expect(totalAvailable).toBe(60);
      expect(bucketCount).toBe(4);
      expect(chosen).toHaveLength(5);

      const perBucket = new Map();
      const uniqueChosen = new Set();
      for (const q of chosen) {
        expect(q.type).toBe('fill-in-number');
        expect(uniqueChosen.has(q.question)).toBe(false);
        uniqueChosen.add(q.question);

        const bucket = getRemedialBucketKey(q, 'PhysicsM4', 'บทที่ 5: งานและพลังงาน', 'ซ่อมบทที่ 5 ครั้งที่ 1');
        perBucket.set(bucket, (perBucket.get(bucket) || 0) + 1);
      }

      expect(perBucket.size).toBe(4);
      expect(Array.from(perBucket.values()).sort()).toEqual([1, 1, 1, 2]);
    }
  });
});

describe('Chapter 5 Remedial 2 Dataset (Conservation of Energy)', () => {
  it('should contain 60 unique fill-in-number questions evenly split across the 4 conservation-of-energy topics', () => {
    expect(ch5Remedial2Items).toHaveLength(60);

    const countsByTopic = new Map();
    const seenQuestions = new Set();

    for (const q of ch5Remedial2Items) {
      expect(q.type).toBe('fill-in-number');
      expect(typeof q.answer).toBe('number');
      expect(Number.isFinite(q.answer)).toBe(true);
      expect(q.subCategory?.main).toBe('บทที่ 5: งานและพลังงาน');
      expect(q.subCategory?.specific).toBe('ซ่อมบทที่ 5 ครั้งที่ 2');
      expect(q.remedialTopic).toBeTruthy();

      expect(seenQuestions.has(q.question)).toBe(false);
      seenQuestions.add(q.question);

      countsByTopic.set(q.remedialTopic, (countsByTopic.get(q.remedialTopic) || 0) + 1);
    }

    expect(countsByTopic.get('กฎการอนุรักษ์พลังงานกล (โน้มถ่วงและจลน์)')).toBe(15);
    expect(countsByTopic.get('กฎการอนุรักษ์พลังงานกลกับสปริง')).toBe(15);
    expect(countsByTopic.get('กฎการอนุรักษ์พลังงานเมื่อมีแรงเสียดทานและแรงภายนอก')).toBe(15);
    expect(countsByTopic.get('การประยุกต์กฎการอนุรักษ์พลังงานแบบหลายช่วงและระบบมวล')).toBe(15);
  });

  it('should always sample all 4 Chapter 5 Remedial 2 sub-topics with counts [1, 1, 1, 2] across 100 runs', () => {
    const taggedQuestions = ch5Remedial2Items.map((q) => ({
      ...q,
      sourceQuizCategory: 'PhysicsM4',
    }));

    const grouped = buildGroupedQuizData(taggedQuestions);
    const selectedChapters = new Set();
    const selectedTopics = new Set(['PhysicsM4___บทที่ 5: งานและพลังงาน___ซ่อมบทที่ 5 ครั้งที่ 2']);

    for (let run = 0; run < 100; run++) {
      const { chosen, totalAvailable, bucketCount } = selectBalancedRemedialQuestions(
        grouped,
        selectedChapters,
        selectedTopics,
        5
      );

      expect(totalAvailable).toBe(60);
      expect(bucketCount).toBe(4);
      expect(chosen).toHaveLength(5);

      const perBucket = new Map();
      const uniqueChosen = new Set();
      for (const q of chosen) {
        expect(q.type).toBe('fill-in-number');
        expect(uniqueChosen.has(q.question)).toBe(false);
        uniqueChosen.add(q.question);

        const bucket = getRemedialBucketKey(q, 'PhysicsM4', 'บทที่ 5: งานและพลังงาน', 'ซ่อมบทที่ 5 ครั้งที่ 2');
        perBucket.set(bucket, (perBucket.get(bucket) || 0) + 1);
      }

      expect(perBucket.size).toBe(4);
      expect(Array.from(perBucket.values()).sort()).toEqual([1, 1, 1, 2]);
    }
  });
});

describe('Chapter 5 Remedial 3 Dataset (Simple Machines - All 6 Types)', () => {
  it('should contain 60 unique fill-in-number questions evenly split across all 6 simple machines', () => {
    expect(ch5Remedial3Items).toHaveLength(60);

    const countsByTopic = new Map();
    const seenQuestions = new Set();

    for (const q of ch5Remedial3Items) {
      expect(q.type).toBe('fill-in-number');
      expect(typeof q.answer).toBe('number');
      expect(Number.isFinite(q.answer)).toBe(true);
      expect(q.subCategory?.main).toBe('บทที่ 5: งานและพลังงาน');
      expect(q.subCategory?.specific).toBe('ซ่อมบทที่ 5 ครั้งที่ 3');
      expect(q.remedialTopic).toBeTruthy();

      expect(seenQuestions.has(q.question)).toBe(false);
      seenQuestions.add(q.question);

      countsByTopic.set(q.remedialTopic, (countsByTopic.get(q.remedialTopic) || 0) + 1);
    }

    expect(countsByTopic.get('คาน (Lever)')).toBe(10);
    expect(countsByTopic.get('รอก (Pulley)')).toBe(10);
    expect(countsByTopic.get('พื้นเอียง (Inclined Plane)')).toBe(10);
    expect(countsByTopic.get('ล้อและเพลา (Wheel and Axle)')).toBe(10);
    expect(countsByTopic.get('ลิ่ม (Wedge)')).toBe(10);
    expect(countsByTopic.get('สกรู (Screw)')).toBe(10);
  });

  it('should sample 5 distinct simple machines when count=5 and all 6 when count=6 across 100 runs', () => {
    const taggedQuestions = ch5Remedial3Items.map((q) => ({
      ...q,
      sourceQuizCategory: 'PhysicsM4',
    }));

    const grouped = buildGroupedQuizData(taggedQuestions);
    const selectedChapters = new Set();
    const selectedTopics = new Set(['PhysicsM4___บทที่ 5: งานและพลังงาน___ซ่อมบทที่ 5 ครั้งที่ 3']);

    for (let run = 0; run < 100; run++) {
      const res5 = selectBalancedRemedialQuestions(grouped, selectedChapters, selectedTopics, 5);
      expect(res5.totalAvailable).toBe(60);
      expect(res5.bucketCount).toBe(6);
      expect(res5.chosen).toHaveLength(5);
      const buckets5 = new Set(res5.chosen.map((q) => getRemedialBucketKey(q, 'PhysicsM4', 'บทที่ 5: งานและพลังงาน', 'ซ่อมบทที่ 5 ครั้งที่ 3')));
      expect(buckets5.size).toBe(5);

      const res6 = selectBalancedRemedialQuestions(grouped, selectedChapters, selectedTopics, 6);
      expect(res6.chosen).toHaveLength(6);
      const buckets6 = new Set(res6.chosen.map((q) => getRemedialBucketKey(q, 'PhysicsM4', 'บทที่ 5: งานและพลังงาน', 'ซ่อมบทที่ 5 ครั้งที่ 3')));
      expect(buckets6.size).toBe(6);
    }
  });
});

describe('POSN Astronomy M.2 Midterm Remedial Dataset (junior_midterm_m2-re1)', () => {
  it('should contain 120 unique items: 60 fill-in-number + 60 MCQ evenly split across 5 topics (12 each)', () => {
    expect(posnAstroM2MidtermRemedialItems).toHaveLength(120);

    const fillInCounts = new Map();
    const mcqCounts = new Map();
    const seenQuestions = new Set();

    for (const q of posnAstroM2MidtermRemedialItems) {
      expect(['fill-in-number', 'question']).toContain(q.type);
      expect(q.subCategory?.main).toBe('POSN_Astronomy');
      expect(q.subCategory?.specific).toBe('ซ่อมกลางภาค สอวน.ดาราศาสตร์ ม.2');
      expect(q.remedialTopic).toBeTruthy();

      expect(seenQuestions.has(q.question)).toBe(false);
      seenQuestions.add(q.question);

      if (q.type === 'fill-in-number') {
        expect(typeof q.answer).toBe('number');
        expect(Number.isFinite(q.answer)).toBe(true);
        fillInCounts.set(q.remedialTopic, (fillInCounts.get(q.remedialTopic) || 0) + 1);
      } else {
        expect(Array.isArray(q.options)).toBe(true);
        expect(q.options).toHaveLength(4);
        expect(q.options).toContain(q.answer);
        mcqCounts.set(q.remedialTopic, (mcqCounts.get(q.remedialTopic) || 0) + 1);
      }
    }

    const expectedTopics = [
      'กฎของฮับเบิลและเอกภพวิทยา',
      'การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์',
      'มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง',
      'โชติมาตรและโมดูลัสระยะทาง',
      'แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ',
    ];
    for (const topic of expectedTopics) {
      expect(fillInCounts.get(topic)).toBe(12);
      expect(mcqCounts.get(topic)).toBe(12);
    }
  });

  it('should isolate remedial-only MCQs into remedialMcq and never leak into theory/calculation', () => {
    const taggedQuestions = posnAstroM2MidtermRemedialItems.map((q) => ({
      ...q,
      sourceQuizCategory: 'PosnAstroJunior',
      isRemedialOnly: true,
    }));

    const grouped = buildGroupedQuizData(taggedQuestions);
    const topicData = grouped.PosnAstroJunior.POSN_Astronomy['ซ่อมกลางภาค สอวน.ดาราศาสตร์ ม.2'];
    expect(topicData.theory).toHaveLength(0);
    expect(topicData.calculation).toHaveLength(0);
    expect(topicData.fillIn).toHaveLength(60);
    expect(topicData.remedialMcq).toHaveLength(60);
  });

  it('should always sample 5 MCQs [1,1,1,1,1] + 5 fill-in [1,1,1,1,1] in hybrid mode over 100 runs', () => {
    const taggedQuestions = posnAstroM2MidtermRemedialItems.map((q) => ({
      ...q,
      sourceQuizCategory: 'PosnAstroJunior',
      isRemedialOnly: true,
    }));

    const grouped = buildGroupedQuizData(taggedQuestions);
    const selectedChapters = new Set();
    const selectedTopics = new Set(['PosnAstroJunior___POSN_Astronomy___ซ่อมกลางภาค สอวน.ดาราศาสตร์ ม.2']);

    for (let run = 0; run < 100; run++) {
      const res = selectHybridRemedialQuestions(grouped, selectedChapters, selectedTopics, 5, 5);
      expect(res.totalMcqAvailable).toBe(60);
      expect(res.totalFillInAvailable).toBe(60);
      expect(res.mcqBucketCount).toBe(5);
      expect(res.fillInBucketCount).toBe(5);
      expect(res.chosen).toHaveLength(10);

      const first5 = res.chosen.slice(0, 5);
      const last5 = res.chosen.slice(5, 10);
      expect(first5.every((q) => q.type === 'question')).toBe(true);
      expect(last5.every((q) => q.type === 'fill-in-number')).toBe(true);

      const mcqBuckets = new Set(first5.map((q) => getRemedialBucketKey(q, 'PosnAstroJunior', 'POSN_Astronomy', 'ซ่อมกลางภาค สอวน.ดาราศาสตร์ ม.2')));
      const fillInBuckets = new Set(last5.map((q) => getRemedialBucketKey(q, 'PosnAstroJunior', 'POSN_Astronomy', 'ซ่อมกลางภาค สอวน.ดาราศาสตร์ ม.2')));
      expect(mcqBuckets.size).toBe(5);
      expect(fillInBuckets.size).toBe(5);
    }
  });

  it('should enforce split-pass criteria (MCQ >= 3/5 AND Fill-in >= 3/5) and anti-cheat disqualification', () => {
    const shuffledQuestions = [
      ...Array.from({ length: 5 }, (_, i) => ({ type: 'question', number: i + 1 })),
      ...Array.from({ length: 5 }, (_, i) => ({ type: 'fill-in-number', number: i + 6 })),
    ];
    const makeAnswers = (mcqRight, fillRight) => [
      ...Array.from({ length: 5 }, (_, i) => ({ isCorrect: i < mcqRight })),
      ...Array.from({ length: 5 }, (_, i) => ({ isCorrect: i < fillRight })),
    ];
    const rule = { mode: 'split', mcqTotal: 5, mcqPass: 3, fillInTotal: 5, fillInPass: 3 };

    const passExact = evaluateRemedialStatus({ shuffledQuestions, userAnswers: makeAnswers(3, 3), remedialRule: rule });
    expect(passExact.isSplit).toBe(true);
    expect(passExact.isPassed).toBe(true);

    const failFill = evaluateRemedialStatus({ shuffledQuestions, userAnswers: makeAnswers(5, 2), remedialRule: rule });
    expect(failFill.isPassed).toBe(false);
    expect(failFill.mcqCorrect).toBe(5);
    expect(failFill.fillInCorrect).toBe(2);

    const failMcq = evaluateRemedialStatus({ shuffledQuestions, userAnswers: makeAnswers(2, 5), remedialRule: rule });
    expect(failMcq.isPassed).toBe(false);
    expect(failMcq.mcqCorrect).toBe(2);
    expect(failMcq.fillInCorrect).toBe(5);

    const disqualified = evaluateRemedialStatus({
      shuffledQuestions,
      userAnswers: makeAnswers(4, 4),
      remedialRule: rule,
      remedialFailedReason: 'tab_switch_limit',
    });
    expect(disqualified.isPassed).toBe(false);
  });
});
