import { en } from '@/lib/i18n/dictionaries/en'
import { SCORES, type ScoreKey, type Scores } from '@/lib/scores'

export const MIN_REFLECTION_LENGTH = 10

// About two pages. Far more than anyone writes in a check-in, and it stops a
// pasted document from going into the AI prompt whole.
export const MAX_REFLECTION_LENGTH = 5000

// Cap for the coach's optional "did anything change this week?" note.
export const MAX_CHANGE_NOTE_LENGTH = 500

// Earliest calendar day a coach may date a check-in. Fat-finger guard only —
// nothing in the product predates this.
export const MIN_CHECK_IN_DAY = '2020-01-01'

export type CheckInFormErrors = {
  date?: string
  weight?: string
  loggedProtein?: string
  loggedCarbs?: string
  loggedFats?: string
  sleepScore?: string
  fatigueScore?: string
  clientReflection?: string
  changeNote?: string
  scores?: Partial<Record<ScoreKey, string>>
  _form?: string
  // What was typed, sent back with every error. React resets the form after a
  // server action, so without this one bad number would wipe a whole reflection.
  _values?: Record<string, string>
}

type ValidatedCheckIn = {
  ok: true
  weight: number
  // null when the coach does not work with nutrition, so nothing was asked.
  logged: { loggedProtein: number; loggedCarbs: number; loggedFats: number } | null
  sleepScore: number
  fatigueScore: number
  cycleAffected: boolean
  scores: Scores
  clientReflection: string
  // Coach's optional this-week change note, trimmed; '' when blank (the coach
  // actions store '' as null). No minimum — "new job" is a meaningful note.
  // The portal forms never submit it and the portal action never writes it.
  changeNote: string
  // Validated "YYYY-MM-DD" calendar day. Present iff requireDate was passed —
  // only the coach forms submit a date; portal check-ins are always stamped
  // now() server-side so clients can never backdate.
  date?: string
}

type ValidationResult =
  | { ok: false; errors: CheckInFormErrors }
  | ValidatedCheckIn

// requireReflection is opt-in so only the client portal form enforces the
// free-text reflection's PRESENCE. The coach-side manual-entry form shares this
// validator and must not be forced to write the client's words on their behalf —
// there the field is optional (empty is valid), but a non-empty entry is held to
// the same minimum length so the AI never reads junk like "ok".
// requireDate is opt-in for the same reason in reverse: only the COACH forms
// carry an editable date (logging or correcting a client's history); the portal
// forms have no date field and their rows keep the now() default.
// nutrition and scores come from the coach's settings (lib/coach-config.ts), and
// messages from the client's language on the portal.
type ValidateOptions = {
  requireReflection?: boolean
  requireDate?: boolean
  nutrition?: boolean
  scores?: ScoreKey[]
  messages?: typeof en.portal.errors
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/**
 * The latest calendar day it can be anywhere right now (UTC+14). The server runs
 * in UTC, so a coach in Athens at half past midnight is already a day ahead of
 * it, and "today" must not be refused as the future.
 */
function latestDayAnywhere(): string {
  return new Date(Date.now() + 14 * 3_600_000).toISOString().slice(0, 10)
}

/**
 * A number as people type it. Phones set to Greek, Dutch or German offer a comma
 * and no dot, and parseFloat reads "78,5" as 78. Anything that is not wholly a
 * number is NaN, never a part of it.
 */
export function parseTypedNumber(raw: FormDataEntryValue | null): number {
  const text = String(raw ?? '').trim().replace(',', '.')
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : NaN
}

/**
 * Combine a validated "YYYY-MM-DD" day with the time-of-day of `time`.
 * Used so a date edit moves only the calendar day and keeps the row's original
 * clock time (ordering between same-day rows stays stable), and a backdated
 * create stamps the current clock time onto the picked day.
 */
export function combineDayWithTime(day: string, time: Date): Date {
  const [y, m, d] = day.split('-').map(Number)
  const combined = new Date(time)
  combined.setFullYear(y, m - 1, d)
  return combined
}

export function validateCheckInFormData(
  formData: FormData,
  {
    requireReflection = false,
    requireDate = false,
    nutrition = true,
    scores: activeScores = [],
    messages = en.portal.errors,
  }: ValidateOptions = {},
): ValidationResult {
  const errors: CheckInFormErrors = {}

  function numberInRange(field: string, min: number, max: number): number {
    return checkRange(parseTypedNumber(formData.get(field)), min, max)
  }
  function checkRange(value: number, min: number, max: number): number {
    return value >= min && value <= max ? value : NaN
  }

  const weight = numberInRange('weight', 30, 300)
  if (Number.isNaN(weight)) errors.weight = messages.range(30, 300)

  const sleepScore = Math.round(numberInRange('sleepScore', 1, 10))
  if (Number.isNaN(sleepScore)) errors.sleepScore = messages.range(1, 10)
  const fatigueScore = Math.round(numberInRange('fatigueScore', 1, 10))
  if (Number.isNaN(fatigueScore)) errors.fatigueScore = messages.range(1, 10)

  let logged: ValidatedCheckIn['logged'] = null
  if (nutrition) {
    logged = {
      loggedProtein: Math.round(numberInRange('loggedProtein', 0, 1000)),
      loggedCarbs: Math.round(numberInRange('loggedCarbs', 0, 1000)),
      loggedFats: Math.round(numberInRange('loggedFats', 0, 1000)),
    }
    if (Number.isNaN(logged.loggedProtein)) errors.loggedProtein = messages.range(0, 1000)
    if (Number.isNaN(logged.loggedCarbs)) errors.loggedCarbs = messages.range(0, 1000)
    if (Number.isNaN(logged.loggedFats)) errors.loggedFats = messages.range(0, 1000)
  }

  // The extra scores may stay empty: not everyone wears a band every week.
  const scores: Scores = {}
  for (const key of activeScores) {
    if (!String(formData.get(`score-${key}`) ?? '').trim()) continue
    const { min, max } = SCORES[key]
    const value = numberInRange(`score-${key}`, min, max)
    if (Number.isNaN(value)) errors.scores = { ...errors.scores, [key]: messages.range(min, max) }
    else scores[key] = Math.round(value)
  }

  let date: string | undefined
  if (requireDate) {
    const dateRaw = String(formData.get('date') ?? '').trim()
    if (!DAY_RE.test(dateRaw) || Number.isNaN(new Date(`${dateRaw}T00:00:00`).getTime()))
      errors.date = 'Enter a valid date.'
    else if (dateRaw > latestDayAnywhere())
      errors.date = 'Check-in date cannot be in the future.'
    else if (dateRaw < MIN_CHECK_IN_DAY)
      errors.date = `Check-in date cannot be before ${MIN_CHECK_IN_DAY.slice(0, 4)}.`
    else
      date = dateRaw
  }

  const changeNote = String(formData.get('changeNote') ?? '').trim()
  if (changeNote.length > MAX_CHANGE_NOTE_LENGTH)
    errors.changeNote = messages.reflectionLong(MAX_CHANGE_NOTE_LENGTH)

  const clientReflection = String(formData.get('clientReflection') ?? '').trim()
  if (clientReflection.length > MAX_REFLECTION_LENGTH) {
    errors.clientReflection = messages.reflectionLong(MAX_REFLECTION_LENGTH)
  } else if (clientReflection.length < MIN_REFLECTION_LENGTH) {
    if (requireReflection)
      errors.clientReflection = messages.reflectionShort(MIN_REFLECTION_LENGTH)
    else if (clientReflection.length > 0)
      errors.clientReflection =
        `Add at least ${MIN_REFLECTION_LENGTH} characters, or leave it blank if the client gave no reflection.`
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors: { ...errors, _form: messages.check, _values: typedValues(formData) } }
  }

  return {
    ok: true,
    weight,
    logged,
    sleepScore,
    fatigueScore,
    cycleAffected: formData.get('cycleAffected') === 'on',
    scores,
    clientReflection,
    changeNote,
    date,
  }
}

/** Every text field as it was typed, to put back into the form. */
export function typedValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {}
  for (const [name, value] of formData.entries()) {
    if (typeof value === 'string' && !name.startsWith('$ACTION')) values[name] = value
  }
  return values
}
