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

describe('no trend yet is never "on track"', () => {
  it('says so on a first check-in, and a bad one still turns yellow', () => {
    const fine = analyse([checkIn(0, 80)])
    expect(fine.triage).toBe('grey')
    expect(fine.recommendation.headline).not.toMatch(/on track/i)

    const bad = analyse([checkIn(0, 80, { sleepScore: 1, fatigueScore: 10 })])
    expect(bad.triage).toBe('yellow')
    expect(bad.recommendation.headline).not.toMatch(/on track/i)
  })

  it('looks further back for a client returning after a break', () => {
    const result = analyse([checkIn(70, 90), checkIn(3, 79), checkIn(0, 78.5, { sleepScore: 2, fatigueScore: 10 })])
    expect(result.weight.ratePerWeekPct).toBeLessThan(-1)
    expect(result.triage).not.toBe('grey')
  })

  it('but not to last year', () => {
    const lastYear = [checkIn(380, 80), checkIn(373, 79.5), checkIn(366, 79)]
    const result = analyse([...lastYear, checkIn(0, 79)])
    expect(result.weight.ratePerWeekPct).toBeNull()
    expect(result.triage).toBe('grey')
  })
})

describe('losing too fast', () => {
  it('is said, not called "losing slowly", between the target and the brake', () => {
    const result = analyse([checkIn(14, 80), checkIn(7, 79), checkIn(0, 78)])
    expect(result.weight.ratePerWeekPct).toBeCloseTo(-1.27, 1)
    expect(codes(result)).toEqual(['LOSS_TOO_FAST'])
    expect(result.triage).toBe('yellow')
    expect(`${result.weight.vsGoal} ${result.recommendation.headline}`).not.toMatch(/slowly|on track/i)
  })

  it('still calls a real slow loss slow', () => {
    const result = analyse([checkIn(14, 80), checkIn(7, 79.7), checkIn(0, 79.4)])
    expect(result.weight.vsGoal).toMatch(/Losing slowly \(0\.4%/)
    expect(result.triage).toBe('green')
  })

  it.each([
    ['in the last week, hidden by a flat month', [checkIn(21, 80), checkIn(14, 80), checkIn(7, 80), checkIn(0, 76.5)]],
    ['within four days, before there is a trend', [checkIn(4, 80), checkIn(0, 75)]],
  ])('stops everything on a sudden drop %s', (_, checkIns) => {
    const result = analyse(checkIns)
    expect(codes(result)).toContain('SAFETY_RAPID_LOSS')
    expect(result.triage).toBe('red')
    expect(result.recommendation).toMatchObject({ action: 'review', proposedMacros: null })
  })

  it('is a warning on maintenance too, and small drifts are only noted', () => {
    const fast = analyse([checkIn(14, 80), checkIn(7, 79), checkIn(0, 78)], { goal: 'Maintenance' })
    expect(fast.triage).toBe('yellow')
    const slow = analyse([checkIn(14, 80), checkIn(7, 80.4), checkIn(0, 80.8)], { goal: 'Maintenance' })
    expect(slow.flags[0]).toMatchObject({ code: 'MAINTENANCE_DRIFT', severity: 'info' })
    expect(slow.recommendation.headline).not.toMatch(/on track/i)
  })
})

describe('a macro cut', () => {
  const plateau = [checkIn(14, 80), checkIn(7, 80), checkIn(0, 80)]
  const eaten = (protein: number, carbs: number, fats: number) =>
    plateau.map((c) => ({ ...c, loggedProtein: protein, loggedCarbs: carbs, loggedFats: fats }))
  const kcal = (m: { protein: number; carbs: number; fats: number }) => m.protein * 4 + m.carbs * 4 + m.fats * 9

  it('never raises a target that is already under a floor', () => {
    const { proposedMacros } = analyse(eaten(150, 30, 150), { targetProtein: 150, targetCarbs: 30, targetFats: 150 }).recommendation
    expect(proposedMacros!.carbs).toBe(30)
    expect(proposedMacros!.fats).toBeLessThan(150)
  })

  it.each([
    ['would go under 1200 kcal', 120, 90, 45],
    ['has nothing left to take from', 200, 50, 40],
  ])('is not proposed when it %s', (_, targetProtein, targetCarbs, targetFats) => {
    const result = analyse(eaten(targetProtein, targetCarbs, targetFats), { targetProtein, targetCarbs, targetFats })
    expect(result.recommendation).toMatchObject({ action: 'review', proposedMacros: null })
    expect(result.recommendation.headline).toMatch(/don't cut further/)
  })

  it('is always a cut, whatever the targets', () => {
    for (let protein = 60; protein <= 240; protein += 30)
      for (let carbs = 0; carbs <= 400; carbs += 25)
        for (let fats = 20; fats <= 140; fats += 15) {
          const target = { protein, carbs, fats }
          const proposed = analyse(eaten(protein, carbs, fats), { targetProtein: protein, targetCarbs: carbs, targetFats: fats })
            .recommendation.proposedMacros
          if (!proposed) continue
          expect(kcal(proposed)).toBeLessThan(kcal(target))
          expect(kcal(proposed)).toBeGreaterThanOrEqual(1200)
          expect(proposed.protein).toBe(protein)
        }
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
