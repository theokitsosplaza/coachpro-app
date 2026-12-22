import { describe, expect, it } from 'vitest'
import { analyzeClient, normalizeGoal, type CheckInInput, type ClientInput } from '@/lib/coach-engine'

const NOW = new Date('2026-12-22T12:00:00Z')

const client: ClientInput = {
  id: 'c1', name: 'Test', goal: 'Fat Loss',
  targetProtein: 150, targetCarbs: 200, targetFats: 60,
}

function checkIn(daysAgo: number, weight: number, changes: Partial<CheckInInput> = {}): CheckInInput {
  return {
    id: `k${daysAgo}`, date: new Date(NOW.getTime() - daysAgo * 86_400_000), weight,
    sleepScore: 8, fatigueScore: 3, loggedProtein: 150, loggedCarbs: 200, loggedFats: 60,
    ...changes,
  }
}
const analyse = (checkIns: CheckInInput[], changes: Partial<ClientInput> = {}) =>
  analyzeClient({ ...client, ...changes }, checkIns, NOW)
const codes = (result: ReturnType<typeof analyse>) => result.flags.map((f) => f.code)

describe('weight trend', () => {
  it('reads a loss in the target band as on track', () => {
    const result = analyse([checkIn(14, 80), checkIn(7, 79.4), checkIn(0, 78.8)])
    expect(result.weight.ratePerWeekPct).toBeCloseTo(-0.76, 1)
    expect(result.triage).toBe('green')
  })

  it('proposes less food on a real plateau, and never touches protein', () => {
    const result = analyse([checkIn(14, 80), checkIn(7, 80), checkIn(0, 80)])
    expect(codes(result)).toContain('PLATEAU_GOOD_ADHERENCE')
    expect(result.recommendation.proposedMacros?.protein).toBe(150)
    expect(result.recommendation.proposedMacros!.carbs).toBeLessThan(200)
  })

  it('does not call a stall a plateau when the client eats above plan', () => {
    const more = { loggedCarbs: 320 }
    const result = analyse([checkIn(14, 80, more), checkIn(7, 80, more), checkIn(0, 80, more)])
    expect(codes(result)).toContain('STALL_OVEREATING')
    expect(result.recommendation.proposedMacros).toBeNull()
  })

  it('reads no trend from two weigh-ins a day apart', () => {
    // 1 kg of water overnight used to read as almost 9% a week and set off the brake.
    const result = analyse([checkIn(1, 80), checkIn(0, 79)])
    expect(result.weight.ratePerWeekPct).toBeNull()
    expect(codes(result)).not.toContain('SAFETY_RAPID_LOSS')
    expect(result.triage).toBe('grey')
  })
})

describe('safety brakes', () => {
  it('stops everything when weight drops too fast', () => {
    const result = analyse([checkIn(14, 80), checkIn(7, 78), checkIn(0, 76)])
    expect(result.triage).toBe('red')
    expect(result.recommendation).toMatchObject({ action: 'review', proposedMacros: null })
  })

  it('stops a macro proposal when sleep has collapsed two weeks running', () => {
    const tired = { sleepScore: 3 }
    const result = analyse([checkIn(14, 80), checkIn(7, 80, tired), checkIn(0, 80, tired)])
    expect(codes(result)).toContain('SAFETY_SLEEP_COLLAPSE')
    expect(codes(result)).not.toContain('SLEEP_LOW')
    expect(result.recommendation.proposedMacros).toBeNull()
  })

  it('ignores the scale in a cycle-affected week', () => {
    const result = analyse([checkIn(14, 80), checkIn(7, 80), checkIn(0, 81, { cycleAffected: true })])
    expect(codes(result)).toEqual(['CYCLE_AFFECTED'])
  })
})

describe('without nutrition', () => {
  const flat = [checkIn(14, 80), checkIn(7, 80), checkIn(0, 80)]
  const nothingLogged = { loggedProtein: 0, loggedCarbs: 0, loggedFats: 0 }

  it.each([
    ['the coach does not work with it', flat, { tracksNutrition: false }],
    ['the client has no targets', flat, { targetProtein: 0, targetCarbs: 0, targetFats: 0 }],
    ['no food was logged', flat.map((c) => ({ ...c, ...nothingLogged })), {}],
  ])('never proposes macros when %s', (_, checkIns, changes) => {
    for (const goal of ['Fat Loss', 'Muscle Gain', 'Maintenance', 'Recomp']) {
      const result = analyse(checkIns, { ...changes, goal })
      expect(result.recommendation.proposedMacros).toBeNull()
      expect(result.adherence.status).toBe('unknown')
      expect(codes(result)).not.toContain('PROTEIN_LOW')
    }
  })

  it('has no word about food in anything the coach reads', () => {
    const weights = [[80, 80, 80], [80, 79.4, 78.8], [80, 81, 82], [80, 78, 76], [80, 80.4, 80.9]]
    for (const goal of ['Fat Loss', 'Muscle Gain', 'Maintenance', 'Recomp']) {
      for (const [a, b, c] of weights) {
        const { flags, recommendation, weight } = analyse(
          [checkIn(14, a), checkIn(7, b), checkIn(0, c, { sleepScore: 3, fatigueScore: 9 })],
          { goal, tracksNutrition: false },
        )
        const text = [weight.vsGoal, recommendation.headline, recommendation.rationale,
          ...flags.flatMap((f) => [f.title, f.detail])].join(' ')
        // The rapid-loss brake names under-eating as a cause to check, for everyone.
        expect(text.replace(/under-eating/g, '')).not.toMatch(/macro|calorie|protein|intake|eating|carbs|surplus/i)
      }
    }
  })

  it('counts only the weeks with a food log', () => {
    const result = analyse([checkIn(14, 80), checkIn(7, 80, nothingLogged), checkIn(0, 80)])
    expect(result.adherence).toMatchObject({ status: 'on_plan', calorieRatio: 1 })
  })
})

it('understands every goal the client form offers', () => {
  expect(['Fat Loss', 'Muscle Gain', 'Maintenance', 'Recomp'].map(normalizeGoal))
    .toEqual(['fat_loss', 'muscle_gain', 'maintenance', 'recomp'])
})
