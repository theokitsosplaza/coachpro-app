import type { CheckIn, Client } from '@prisma/client'
import { analyzeClient, type Triage } from '@/lib/coach-engine'
import { attentionFlag, nudgeTriage, parseAttentionSignal } from '@/lib/attention-flag'
import { CHECK_IN_STATUS } from '@/lib/check-in-status'
import type { CoachConfig } from '@/lib/coach-config'
import { OVERDUE_DAYS, TRIAGE_ORDER } from '@/lib/triage-constants'
import { engineInput } from '@/lib/analysis'

export interface RosterStatus {
  triage: Triage
  headline: string
  daysSinceLastCheckIn: number | null
  /** What the client wrote that needs a look, in one sentence, or null. */
  attention: string | null
  /** The AI has not read the latest check-in yet, so no attention proves nothing. */
  unread: boolean
}

/** The attention reason saved with a check-in's analysis, if there is one. */
export function savedAttention(aiSynthesis: string | null | undefined): string | null {
  if (!aiSynthesis) return null
  try {
    const saved = JSON.parse(aiSynthesis) as Record<string, unknown>
    return attentionFlag(parseAttentionSignal(saved.attention))?.detail ?? null
  } catch {
    return null
  }
}

/**
 * Where one client stands, for the dashboard and the triage board alike, so the
 * two can never disagree. `client.checkIns` must be oldest first.
 */
export function rosterStatus(
  client: Client & { checkIns: CheckIn[] },
  config: CoachConfig,
  now: Date = new Date(),
): RosterStatus {
  const latest = client.checkIns[client.checkIns.length - 1]
  if (!latest) {
    return { triage: 'grey', headline: 'No check-in yet.', daysSinceLastCheckIn: null, attention: null, unread: false }
  }

  const days = Math.floor((now.getTime() - latest.date.getTime()) / 86_400_000)
  const attention = savedAttention(latest.aiSynthesis)
  const unread = latest.status === CHECK_IN_STATUS.Pending && !latest.aiSynthesis
  if (days > OVERDUE_DAYS) {
    return {
      triage: 'red',
      headline: `Overdue — last check-in ${days} days ago.`,
      daysSinceLastCheckIn: days,
      attention,
      unread,
    }
  }

  const synthesis = analyzeClient(engineInput(client, config), client.checkIns, now)
  return {
    triage: attention ? nudgeTriage(synthesis.triage) : synthesis.triage,
    headline: synthesis.recommendation.headline,
    daysSinceLastCheckIn: days,
    attention,
    unread,
  }
}

/** Most urgent first. Within a colour, what a client wrote comes before a number. */
export function byUrgency(a: RosterStatus, b: RosterStatus): number {
  return (
    TRIAGE_ORDER[a.triage] - TRIAGE_ORDER[b.triage] ||
    Number(b.attention !== null) - Number(a.attention !== null)
  )
}
