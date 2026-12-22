import type { CheckIn, Client } from '@prisma/client'
import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_COACH_CONFIG } from '@/lib/coach-config'
import { byUrgency, rosterStatus } from '@/lib/roster'

vi.mock('@/lib/prisma', () => ({ prisma: {} }))

const NOW = new Date('2026-12-22T12:00:00Z')
const flagged = JSON.stringify({ coachSummary: '', attention: { needsAttention: true, reason: 'Wants to quit.' } })

function client(...checkIns: { daysAgo: number; weight?: number; sleepScore?: number; aiSynthesis?: string }[]) {
  return {
    id: 'c1', name: 'Test', goal: 'Fat Loss', targetProtein: 150, targetCarbs: 200, targetFats: 60,
    checkIns: checkIns.map((c, i) => ({
      id: `k${i}`, date: new Date(NOW.getTime() - c.daysAgo * 86_400_000), weight: c.weight ?? 80,
      sleepScore: c.sleepScore ?? 8, fatigueScore: 3, loggedProtein: 150, loggedCarbs: 200, loggedFats: 60,
      aiSynthesis: c.aiSynthesis ?? null,
    })),
  } as unknown as Client & { checkIns: CheckIn[] }
}
const status = (c: ReturnType<typeof client>) => rosterStatus(c, DEFAULT_COACH_CONFIG, NOW)

describe('the board', () => {
  it('raises a client on track by the numbers but struggling in words', () => {
    const c = client({ daysAgo: 14 }, { daysAgo: 7, weight: 79.4 }, { daysAgo: 0, weight: 78.8, aiSynthesis: flagged })
    expect(status(c)).toMatchObject({ triage: 'yellow', attention: 'Wants to quit.' })
  })

  it('raises a first check-in too', () => {
    expect(status(client({ daysAgo: 0, aiSynthesis: flagged })).triage).toBe('yellow')
    expect(status(client({ daysAgo: 0 })).triage).toBe('grey')
  })

  it('never lowers a red client', () => {
    const c = client({ daysAgo: 14 }, { daysAgo: 7, weight: 78 }, { daysAgo: 0, weight: 76, aiSynthesis: flagged })
    expect(status(c).triage).toBe('red')
  })

  it('shows red, then words, then numbers, then the rest', () => {
    const overdue = status(client({ daysAgo: 20 }))
    const words = status(client({ daysAgo: 0, aiSynthesis: flagged }))
    const numbers = status(client({ daysAgo: 14 }, { daysAgo: 7, weight: 79.4 }, { daysAgo: 0, weight: 78.8, sleepScore: 3 }))
    const fine = status(client({ daysAgo: 14 }, { daysAgo: 7, weight: 79.4 }, { daysAgo: 0, weight: 78.8 }))
    expect([fine, numbers, words, overdue].sort(byUrgency)).toEqual([overdue, words, numbers, fine])
  })

  it('survives a broken saved analysis', () => {
    expect(status(client({ daysAgo: 0, aiSynthesis: '{oops' })).attention).toBeNull()
  })
})
