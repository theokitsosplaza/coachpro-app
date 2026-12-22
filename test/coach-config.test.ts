import { describe, expect, it } from 'vitest'
import { changesAnalysis, DEFAULT_COACH_CONFIG, mergeCoachConfig } from '@/lib/coach-config'
import { LANGUAGES } from '@/lib/i18n/languages'
import { mergeScores, parseScores, renderScores } from '@/lib/scores'
import { filterValidProposals, showsCycleQuestion } from '@/lib/questionnaire'

describe('coach settings', () => {
  it.each([null, 'x', [], { showMacros: 'no', scores: 'stress', summaryStyle: 1 }])('fall back to the defaults for %j', (stored) => {
    expect(mergeCoachConfig(stored)).toEqual(DEFAULT_COACH_CONFIG)
  })

  it('keep known scores only, in a fixed order', () => {
    expect(mergeCoachConfig({ scores: ['hrv', 'nonsense', 'stress'] }).scores).toEqual(['stress', 'hrv'])
  })

  it('make old analyses outdated only when the AI would write something else', () => {
    const { defaultClientLanguage, ...rest } = DEFAULT_COACH_CONFIG
    expect(changesAnalysis(DEFAULT_COACH_CONFIG, { ...rest, defaultClientLanguage, setupDone: true })).toBe(false)
    expect(changesAnalysis(DEFAULT_COACH_CONFIG, { ...DEFAULT_COACH_CONFIG, defaultClientLanguage: 'el' })).toBe(false)
    expect(changesAnalysis(DEFAULT_COACH_CONFIG, { ...DEFAULT_COACH_CONFIG, scores: ['stress'] })).toBe(true)
  })
})

describe('extra scores', () => {
  it('drop anything out of range', () => {
    expect(parseScores({ stress: 7, hunger: 11, hrv: 'x', other: 3 })).toEqual({ stress: 7 })
  })

  it('go to the AI with last week next to them', () => {
    expect(renderScores(['stress'], { stress: 8, hunger: 2 }, { stress: 4 }))
      .toBe('Stress: 8/10 (1 = calm, 10 = overwhelmed), last check-in 4/10')
    expect(renderScores([], { stress: 8 }, {})).toBe('')
  })

  it('survive an edit when the coach no longer asks for them', () => {
    expect(mergeScores({ stress: 7, hunger: 3 }, ['stress'], {})).toEqual({ hunger: 3 })
    expect(mergeScores({ stress: 7 }, ['stress'], { stress: 5 })).toEqual({ stress: 5 })
  })
})

it('no fallback message has a number in it, in any language', () => {
  for (const { dictionary } of Object.values(LANGUAGES)) {
    expect(dictionary.reviewBrakeFallback('Maria')).not.toMatch(/\d/)
  }
})

it('every translation has every key', () => {
  const keys = (o: object): string[] =>
    Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v).map((x) => `${k}.${x}`) : [k])).sort()
  for (const { dictionary } of Object.values(LANGUAGES)) {
    expect(keys(dictionary)).toEqual(keys(LANGUAGES.en.dictionary))
  }
})

describe('the questionnaire', () => {
  const answers = { answeredAt: '', answers: [{ questionId: 'job', label: 'Job', type: 'select' as const, value: 'Physical' }] }
  const questions = [{ id: 'job', label: 'Job', type: 'select' as const, options: ['Desk', 'Physical'] }]
  const proposal = { questionId: 'job', proposedValue: 'desk', evidence: 'new job', source: 'changeNote' as const }

  it('offers a change only to an exact option, once, on a question that still exists', () => {
    expect(filterValidProposals([proposal], questions, answers, [])).toMatchObject([{ proposedValue: 'Desk', oldValue: 'Physical' }])
    expect(filterValidProposals([{ ...proposal, proposedValue: 'Desk, was physical' }], questions, answers, [])).toEqual([])
    expect(filterValidProposals([proposal], questions, answers, [{ questionId: 'job', resolution: 'dismissed', at: '' }])).toEqual([])
    expect(filterValidProposals([proposal], [], answers, [])).toEqual([])
  })

  it('asks about the cycle unless the client is known to be male', () => {
    const sex = (value: string) => ({ answers: [{ questionId: 'sex', label: 'Sex', type: 'select', value }] })
    expect([null, sex('Female'), sex('Prefer not to say'), sex('Male')].map(showsCycleQuestion)).toEqual([true, true, true, false])
  })
})
