const DAY_MS = 86_400_000;
const HALF_LIFE_DAYS = 30;

// Preferences influence ranking temporarily; hiding remains an explicit, durable exclusion.
export function rankWithMemberFeedback(score, feedbackRows, now = Date.now()) {
  let adjustment = 0;
  let interested = 0;
  let notInterested = 0;
  let hidden = false;
  for (const row of feedbackRows) {
    if (row.feedback === 'HIDE_LISTING') { hidden = true; continue; }
    const updated = Date.parse(row.updatedAt ?? '');
    const ageDays = Number.isFinite(updated) ? Math.max(0, (now - updated) / DAY_MS) : 0;
    const decay = Math.pow(0.5, ageDays / HALF_LIFE_DAYS);
    if (row.feedback === 'INTERESTED') { interested++; adjustment += 8 * decay; }
    if (row.feedback === 'NOT_INTERESTED') { notInterested++; adjustment -= 20 * decay; }
  }
  return {
    hidden,
    score: Math.max(0, Math.min(100, score + adjustment)),
    memberFeedback: { interested, notInterested },
    feedbackAdjustment: Math.round(adjustment * 100) / 100,
    feedbackHalfLifeDays: HALF_LIFE_DAYS
  };
}
