import { describe, it, expect, vi } from 'vitest';
import { quizItems as ch4RemedialItems } from '../data/phy_m4/phy_m4_ch4-re1-data.js';
import { quizItems as ch5RemedialItems } from '../data/phy_m4/phy_m4_ch5-re1-data.js';
import { quizItems as ch5Remedial2Items } from '../data/phy_m4/phy_m4_ch5-re2-data.js';
import { quizItems as ch5Remedial3Items } from '../data/phy_m4/phy_m4_ch5-re3-data.js';
import {
  buildGroupedQuizData,
  getRemedialBucketKey,
  selectBalancedRemedialQuestions,
} from '../scripts/custom-quiz-handler.js';

vi.mock('../scripts/modal-handler.js', () => ({ ModalHandler: vi.fn() }));
vi.mock('../scripts/data-manager.js', () => ({
  fetchAllQuizData: vi.fn(),
  getQuizProgress: vi.fn(),
  categoryDetails: {},
}));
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
