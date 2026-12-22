// Server component — runs the engine for every client and passes triage
// results to the interactive board. No "use client" so DB + engine run
// server-side with no client waterfall.

import { prisma } from '@/lib/prisma';
import { TriageBoardClient, type TriageClientRow } from './TriageBoardClient';
import { byUrgency, rosterStatus } from '@/lib/roster';
import { mergeCoachConfig } from '@/lib/coach-config';
import { verifyCoachSession } from '@/lib/dal';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default async function TriagePage() {
  const coach = await verifyCoachSession();

  let rows: TriageClientRow[] = [];

  try {
    const clients = await prisma.client.findMany({
      where: { coachId: coach.id, archivedAt: null },
      include: {
        checkIns: { orderBy: [{ date: 'asc' }, { id: 'asc' }] },
      },
      orderBy: { name: 'asc' },
    });

    const config = mergeCoachConfig(coach.config);
    rows = clients
      .map((c) => ({
        id: c.id,
        name: c.name,
        initials: initials(c.name),
        goal: c.goal,
        currentPhase: c.currentPhase,
        ...rosterStatus(c, config),
      }))
      .sort(byUrgency);
  } catch (err) {
    console.error('[triage page] DB error:', err);
  }

  return <TriageBoardClient rows={rows} />;
}
