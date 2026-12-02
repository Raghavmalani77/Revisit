// Core spaced-repetition intervals in days (from project spec)
const INTERVALS = [1, 3, 7, 21];
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Return a Date shifted forward by `days` days from `baseDate`.
 */
function addDays(baseDate, days) {
  return new Date(baseDate.getTime() + days * ONE_DAY_MS);
}

/**
 * Return the end of `baseDate`'s UTC calendar day (23:59:59.999Z)
 * so any problem scheduled for today is included in "Today's Revisions".
 */
function getEndOfDayUTC(baseDate = new Date()) {
  return new Date(
    Date.UTC(
      baseDate.getUTCFullYear(),
      baseDate.getUTCMonth(),
      baseDate.getUTCDate(),
      23,
      59,
      59,
      999
    )
  );
}

/**
 * Return UTC midnight timestamp (ms) for calendar-day difference calculations.
 */
function getUtcDayNumber(date) {
  const utcMidnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.floor(utcMidnight / ONE_DAY_MS);
}

/**
 * Compute initial intervalIndex and nextRevisionAt when a problem is first added.
 * - Confidence 1-2: review tomorrow (1 day)
 * - Confidence 3:   review in 3 days
 * - Confidence 4-5: review in 7 days
 */
function computeInitialSchedule(confidence, now = new Date()) {
  let intervalIndex = 0;
  if (confidence === 3) {
    intervalIndex = 1;
  } else if (confidence >= 4) {
    intervalIndex = 2;
  }

  const intervalDays = INTERVALS[intervalIndex];
  return {
    intervalIndex,
    intervalDays,
    nextRevisionAt: addDays(now, intervalDays),
  };
}

/**
 * Compute the next revision schedule from current state, confidence,
 * revision history, and the user's latest review outcome ('easy' | 'hard' | 'forgot').
 */
function computeNextSchedule({
  intervalIndex = 0,
  confidence = 3,
  revisionHistory = [],
  outcome,
  now = new Date(),
}) {
  if (!['easy', 'hard', 'forgot'].includes(outcome)) {
    throw new Error(`Invalid revision outcome: ${outcome}`);
  }

  const lastEntry =
    revisionHistory.length > 0 ? revisionHistory[revisionHistory.length - 1] : null;
  const hadPriorEasy = revisionHistory.some((entry) => entry.outcome === 'easy');

  let nextIndex = intervalIndex;
  let nextConfidence = confidence;

  if (outcome === 'forgot') {
    // Reset completely to 1-day interval and lower confidence
    nextIndex = 0;
    nextConfidence = Math.max(1, confidence - 1);
  } else if (outcome === 'hard') {
    // Repeat current interval, or step back 1 if struggling twice in a row
    if (lastEntry && (lastEntry.outcome === 'hard' || lastEntry.outcome === 'forgot')) {
      nextIndex = Math.max(0, intervalIndex - 1);
    }
    if (confidence > 3) {
      nextConfidence = confidence - 1;
    }
  } else if (outcome === 'easy') {
    nextIndex = Math.min(intervalIndex + 1, INTERVALS.length - 1);
    // Guardrail: if confidence was low (<=2) with no prior easy review, cap jump at 3 days
    if (confidence <= 2 && !hadPriorEasy) {
      nextIndex = Math.min(nextIndex, 1);
    }
    nextConfidence = Math.min(5, confidence + 1);
  }

  const intervalDays = INTERVALS[nextIndex];
  return {
    intervalIndex: nextIndex,
    intervalDays,
    nextRevisionAt: addDays(now, intervalDays),
    confidence: nextConfidence,
  };
}

/**
 * Compute updated daily streak counters using UTC calendar days.
 */
function computeUpdatedStreak(
  { currentStreak = 0, longestStreak = 0, lastActivityDate = null },
  now = new Date()
) {
  if (!lastActivityDate) {
    return {
      currentStreak: 1,
      longestStreak: Math.max(longestStreak, 1),
      lastActivityDate: now,
    };
  }

  const dayDiff = getUtcDayNumber(now) - getUtcDayNumber(new Date(lastActivityDate));

  if (dayDiff <= 0) {
    // Already active today: keep current streak intact
    return {
      currentStreak: Math.max(currentStreak, 1),
      longestStreak: Math.max(longestStreak, currentStreak, 1),
      lastActivityDate: now,
    };
  }

  if (dayDiff === 1) {
    const updated = currentStreak + 1;
    return {
      currentStreak: updated,
      longestStreak: Math.max(longestStreak, updated),
      lastActivityDate: now,
    };
  }

  // Missed 1+ full days: reset current streak to 1
  return {
    currentStreak: 1,
    longestStreak: Math.max(longestStreak, 1),
    lastActivityDate: now,
  };
}

module.exports = {
  INTERVALS,
  addDays,
  getEndOfDayUTC,
  computeInitialSchedule,
  computeNextSchedule,
  computeUpdatedStreak,
};
