import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAX_REFLECTION_LENGTH, parseTypedNumber, validateCheckInFormData } from '@/lib/check-in-validation'
import { el } from '@/lib/i18n/dictionaries/el'

function form(changes: Record<string, string> = {}): FormData {
  const data = new FormData()
  const fields = {
    weight: '78.5', loggedProtein: '150', loggedCarbs: '200', loggedFats: '60',
    sleepScore: '7', fatigueScore: '4', clientReflection: 'A normal week, slept well.', ...changes,
  }
  for (const [name, value] of Object.entries(fields)) data.set(name, value)
  return data
}

it.each([
  ['78,5', 78.5], ['78.5', 78.5], [' 80 ', 80], ['0', 0],
  ['', NaN], ['78,5kg', NaN], ['1.234,5', NaN], ['-5', NaN], ['1e3', NaN],
])('reads %j as %d', (typed, expected) => {
  expect(parseTypedNumber(typed)).toBe(expected)
})

describe('a check-in', () => {
  afterEach(() => { vi.useRealTimers() })

  it('accepts a decimal comma', () => {
    expect(validateCheckInFormData(form({ weight: '78,5' }))).toMatchObject({ ok: true, weight: 78.5 })
  })

  it('sends back everything that was typed when one field is wrong', () => {
    const result = validateCheckInFormData(form({ weight: '785' }), { requireReflection: true })
    expect(result).toMatchObject({
      ok: false,
      errors: { _values: { weight: '785', clientReflection: 'A normal week, slept well.' } },
    })
  })

  it('needs words from a client, but not from a coach', () => {
    expect(validateCheckInFormData(form({ clientReflection: '' }), { requireReflection: true }).ok).toBe(false)
    expect(validateCheckInFormData(form({ clientReflection: '' })).ok).toBe(true)
    expect(validateCheckInFormData(form({ clientReflection: 'ok' })).ok).toBe(false)
  })

  it('refuses a pasted book', () => {
    expect(validateCheckInFormData(form({ clientReflection: 'a'.repeat(MAX_REFLECTION_LENGTH + 1) })).ok).toBe(false)
  })

  it('answers in the client language', () => {
    const result = validateCheckInFormData(form({ sleepScore: '11' }), { messages: el.portal.errors })
    expect(!result.ok && result.errors.sleepScore).toBe('Βάλε έναν αριθμό από 1 έως 10.')
  })

  it('does not ask a training-only client for food', () => {
    const data = form()
    for (const name of ['loggedProtein', 'loggedCarbs', 'loggedFats']) data.delete(name)
    expect(validateCheckInFormData(data).ok).toBe(false)
    expect(validateCheckInFormData(data, { nutrition: false })).toMatchObject({ ok: true, logged: null })
  })

  it('takes only the scores the coach asks for, and lets them stay empty', () => {
    const data = form({ 'score-stress': '7', 'score-hunger': '3', 'score-hrv': '' })
    expect(validateCheckInFormData(data, { scores: ['stress', 'hrv'] })).toMatchObject({ scores: { stress: 7 } })
    const high = validateCheckInFormData(form({ 'score-stress': '11' }), { scores: ['stress'] })
    expect(!high.ok && high.errors.scores?.stress).toBeTruthy()
  })

  it('lets a coach in Athens log today just after midnight', () => {
    vi.useFakeTimers({ now: new Date('2026-12-22T22:30:00Z') })
    expect(validateCheckInFormData(form({ date: '2026-12-23' }), { requireDate: true }).ok).toBe(true)
    expect(validateCheckInFormData(form({ date: '2026-12-25' }), { requireDate: true }).ok).toBe(false)
  })
})
