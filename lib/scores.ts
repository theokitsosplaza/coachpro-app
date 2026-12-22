/**
 * The optional check-in scores a coach can switch on. Sleep and fatigue are
 * always asked, because the engine's wellbeing flags read them. These are not
 * read by the engine: the coach sees them, and the AI gets them as context.
 *
 * Stored on CheckIn.scores as { stress: 7, hunger: 3 }. Client-facing labels
 * are translated in lib/i18n/dictionaries, the ones here are for the coach.
 */

export const SCORE_KEYS = ['stress', 'training', 'hunger', 'digestion', 'breathing', 'hrv'] as const

export type ScoreKey = (typeof SCORE_KEYS)[number]
export type Scores = Partial<Record<ScoreKey, number>>

export const SCORES: Record<ScoreKey, {
  label: string
  /** What the numbers mean, for the coach and for the AI. */
  scale: string
  min: number
  max: number
  unit: string
}> = {
  stress:    { label: 'Stress',             scale: '1 = calm, 10 = overwhelmed',             min: 1, max: 10,  unit: '/10' },
  training:  { label: 'Training quality',   scale: '1 = very poor, 10 = best sessions',      min: 1, max: 10,  unit: '/10' },
  hunger:    { label: 'Hunger',             scale: '1 = never hungry, 10 = always hungry',   min: 1, max: 10,  unit: '/10' },
  digestion: { label: 'Digestion',          scale: '1 = very poor, 10 = no problems',        min: 1, max: 10,  unit: '/10' },
  breathing: { label: 'Breathing practice', scale: 'days this week, 0 to 7',                 min: 0, max: 7,   unit: ' days' },
  hrv:       { label: 'HRV',                scale: 'weekly average from a wearable, in ms',  min: 5, max: 300, unit: ' ms' },
}

/** CheckIn.scores → Scores. Drops anything unknown or out of range, never throws. */
export function parseScores(raw: unknown): Scores {
  if (raw == null || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const stored = raw as Record<string, unknown>
  const scores: Scores = {}
  for (const key of SCORE_KEYS) {
    const value = stored[key]
    if (typeof value === 'number' && value >= SCORES[key].min && value <= SCORES[key].max) {
      scores[key] = value
    }
  }
  return scores
}

/**
 * This week's extra scores as lines for the AI, each with last week's value
 * when there is one. Only the scores the coach has switched on now. Empty
 * string when there are none, which leaves the prompt as it was.
 */
export function renderScores(active: ScoreKey[], current: Scores, previous: Scores): string {
  return active
    .filter((key) => current[key] !== undefined)
    .map((key) => {
      const { label, scale, unit } = SCORES[key]
      const before = previous[key] === undefined ? '' : `, last check-in ${previous[key]}${unit}`
      return `${label}: ${current[key]}${unit} (${scale})${before}`
    })
    .join('\n')
}

/**
 * The scores to store after an edit. A score on the form replaces what was
 * there, or removes it when left empty. One the coach has switched off since is
 * not on the form, so it stays.
 */
export function mergeScores(stored: unknown, active: ScoreKey[], submitted: Scores): Scores {
  const merged = parseScores(stored)
  for (const key of active) delete merged[key]
  return { ...merged, ...submitted }
}
