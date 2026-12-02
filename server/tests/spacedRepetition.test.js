const {
  INTERVALS,
  computeInitialSchedule,
  computeNextSchedule,
  computeUpdatedStreak,
  getEndOfDayUTC,
} = require('../src/services/spacedRepetitionService');

describe('spacedRepetitionService (unit tests)', () => {
  const baseDate = new Date('2026-12-01T10:00:00.000Z');

  describe('computeInitialSchedule', () => {
    it('schedules low confidence (1-2) for 1 day', () => {
      const res1 = computeInitialSchedule(1, baseDate);
      const res2 = computeInitialSchedule(2, baseDate);

      expect(res1.intervalIndex).toBe(0);
      expect(res1.intervalDays).toBe(1);
      expect(res1.nextRevisionAt.toISOString()).toBe('2026-12-02T10:00:00.000Z');
      expect(res2.intervalDays).toBe(1);
    });

    it('schedules medium confidence (3) for 3 days', () => {
      const res = computeInitialSchedule(3, baseDate);
      expect(res.intervalIndex).toBe(1);
      expect(res.intervalDays).toBe(3);
      expect(res.nextRevisionAt.toISOString()).toBe('2026-12-04T10:00:00.000Z');
    });

    it('schedules high confidence (4-5) for 7 days', () => {
      const res = computeInitialSchedule(5, baseDate);
      expect(res.intervalIndex).toBe(2);
      expect(res.intervalDays).toBe(7);
      expect(res.nextRevisionAt.toISOString()).toBe('2026-12-08T10:00:00.000Z');
    });
  });

  describe('computeNextSchedule', () => {
    it('advances interval on "easy" and caps at 21 days', () => {
      const step1 = computeNextSchedule({
        intervalIndex: 1,
        confidence: 3,
        revisionHistory: [{ outcome: 'easy' }],
        outcome: 'easy',
        now: baseDate,
      });
      expect(step1.intervalIndex).toBe(2);
      expect(step1.intervalDays).toBe(7);
      expect(step1.confidence).toBe(4);

      const stepMax = computeNextSchedule({
        intervalIndex: 3,
        confidence: 5,
        revisionHistory: [{ outcome: 'easy' }],
        outcome: 'easy',
        now: baseDate,
      });
      expect(stepMax.intervalIndex).toBe(INTERVALS.length - 1);
      expect(stepMax.intervalDays).toBe(21);
      expect(stepMax.confidence).toBe(5);
    });

    it('applies low-confidence guardrail on first "easy" review', () => {
      const res = computeNextSchedule({
        intervalIndex: 1,
        confidence: 2,
        revisionHistory: [],
        outcome: 'easy',
        now: baseDate,
      });
      // Guardrail caps jump at index 1 (3 days) instead of jumping to 7 days
      expect(res.intervalIndex).toBe(1);
      expect(res.intervalDays).toBe(3);
    });

    it('repeats interval on single "hard" and steps back after consecutive "hard" reviews', () => {
      const firstHard = computeNextSchedule({
        intervalIndex: 2,
        confidence: 4,
        revisionHistory: [{ outcome: 'easy' }],
        outcome: 'hard',
        now: baseDate,
      });
      expect(firstHard.intervalIndex).toBe(2);
      expect(firstHard.intervalDays).toBe(7);
      expect(firstHard.confidence).toBe(3);

      const secondHard = computeNextSchedule({
        intervalIndex: 2,
        confidence: 3,
        revisionHistory: [{ outcome: 'hard' }],
        outcome: 'hard',
        now: baseDate,
      });
      expect(secondHard.intervalIndex).toBe(1);
      expect(secondHard.intervalDays).toBe(3);
    });

    it('resets to 1 day on "forgot"', () => {
      const res = computeNextSchedule({
        intervalIndex: 3,
        confidence: 4,
        revisionHistory: [{ outcome: 'easy' }],
        outcome: 'forgot',
        now: baseDate,
      });
      expect(res.intervalIndex).toBe(0);
      expect(res.intervalDays).toBe(1);
      expect(res.confidence).toBe(3);
      expect(res.nextRevisionAt.toISOString()).toBe('2026-12-02T10:00:00.000Z');
    });

    it('throws on invalid outcome', () => {
      expect(() =>
        computeNextSchedule({ intervalIndex: 0, confidence: 3, outcome: 'skipped', now: baseDate })
      ).toThrow();
    });
  });

  describe('computeUpdatedStreak', () => {
    it('starts streak at 1 for first activity', () => {
      const res = computeUpdatedStreak(
        { currentStreak: 0, longestStreak: 0, lastActivityDate: null },
        baseDate
      );
      expect(res.currentStreak).toBe(1);
      expect(res.longestStreak).toBe(1);
    });

    it('keeps streak unchanged for same-day activity', () => {
      const laterSameDay = new Date('2026-12-01T22:30:00.000Z');
      const res = computeUpdatedStreak(
        { currentStreak: 4, longestStreak: 6, lastActivityDate: baseDate },
        laterSameDay
      );
      expect(res.currentStreak).toBe(4);
      expect(res.longestStreak).toBe(6);
    });

    it('increments streak on consecutive UTC day and updates longestStreak', () => {
      const nextDay = new Date('2026-12-02T08:00:00.000Z');
      const res = computeUpdatedStreak(
        { currentStreak: 5, longestStreak: 5, lastActivityDate: baseDate },
        nextDay
      );
      expect(res.currentStreak).toBe(6);
      expect(res.longestStreak).toBe(6);
    });

    it('resets currentStreak to 1 after missing a full day while preserving longestStreak', () => {
      const twoDaysLater = new Date('2026-12-03T08:00:00.000Z');
      const res = computeUpdatedStreak(
        { currentStreak: 5, longestStreak: 10, lastActivityDate: baseDate },
        twoDaysLater
      );
      expect(res.currentStreak).toBe(1);
      expect(res.longestStreak).toBe(10);
    });
  });

  describe('getEndOfDayUTC', () => {
    it('returns 23:59:59.999Z for the given UTC date', () => {
      expect(getEndOfDayUTC(baseDate).toISOString()).toBe('2026-12-01T23:59:59.999Z');
    });
  });
});
