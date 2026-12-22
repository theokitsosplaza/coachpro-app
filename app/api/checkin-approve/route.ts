import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { createClient } from '@/lib/supabase/server';
import { CHECK_IN_STATUS } from '@/lib/check-in-status';
import { parseAttentionSignal } from '@/lib/attention-flag';
import { parseProposals, parseResolutions } from '@/lib/questionnaire';
import { checkInRevision, contentOf } from '@/lib/analysis';

export const dynamic = 'force-dynamic'

// ===========================================================================
// POST /api/checkin-approve
// ---------------------------------------------------------------------------
// Body: {
//   checkInId:       string
//   coachSummary:    string
//   clientMessage?:  string
//   confirmedMacros?: { protein: number; carbs: number; fats: number } | null
// }
//
// Stamps the CheckIn as Approved, saves the AI text, and — when
// confirmedMacros is supplied — updates the Client's macro targets and
// writes a MacroHistory record. All three writes are atomic.
// ===========================================================================

function changedMeanwhile() {
  return NextResponse.json(
    { error: 'The client changed this check-in while you were reading it. Reload the page to see the new version.' },
    { status: 409 },
  );
}

export async function POST(request: Request) {
  // ── 1. Authenticate ──────────────────────────────────────────────────────
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // ── 2. Resolve coach row (confirms caller is actually a coach) ───────────
  const coach = await prisma.coach.findUnique({
    where:  { authUserId: data.claims.sub },
    select: { id: true },
  });
  if (!coach) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // ── 3. Parse and validate body ─────────────────────────────────────────
    const body = await request.json() as {
      checkInId?:       string;
      coachSummary?:    string;
      clientMessage?:   string;
      confirmedMacros?: { protein: number; carbs: number; fats: number } | null;
      attention?:       unknown;
      revision?:        string;
    };

    const { checkInId, coachSummary, clientMessage, confirmedMacros } = body;
    // Re-validate the attention signal server-side. The client cannot smuggle a
    // severity or a different flag — parseAttentionSignal only accepts
    // { needsAttention: true, reason: <non-empty string> } and drops anything else.
    const attention = parseAttentionSignal(body.attention);

    if (!checkInId || !coachSummary) {
      return NextResponse.json(
        { error: 'Request body must include checkInId and coachSummary.' },
        { status: 400 },
      );
    }

    if (typeof coachSummary !== 'string' || (clientMessage != null && typeof clientMessage !== 'string') ||
        coachSummary.length > 5000 || (clientMessage ?? '').length > 1000) {
      return NextResponse.json({ error: 'The summary or the message is too long.' }, { status: 400 });
    }

    if (confirmedMacros != null) {
      const { protein, carbs, fats } = confirmedMacros;
      const invalid = (v: unknown) =>
        typeof v !== 'number' || !Number.isFinite(v) || v < 0;
      if (invalid(protein) || invalid(carbs) || invalid(fats)) {
        return NextResponse.json(
          { error: 'confirmedMacros values must be non-negative finite numbers.' },
          { status: 400 },
        );
      }
      if (
        protein > 2000 ||
        carbs > 2000 ||
        fats > 2000 ||
        (protein * 4 + carbs * 4 + fats * 9) > 20000
      ) {
        return NextResponse.json(
          { error: 'confirmedMacros values are outside the allowable range.' },
          { status: 400 },
        );
      }
    }

    // ── 4. Load check-in and verify coach owns this client ─────────────────
    const existing = await prisma.checkIn.findUnique({
      where:   { id: checkInId },
      include: { client: { select: { id: true, coachId: true } } },
    });

    if (!existing) {
      return NextResponse.json(
        { error: `CheckIn "${checkInId}" not found.` },
        { status: 404 },
      );
    }

    if (existing.client.coachId !== coach.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // ── 5. Idempotency guard ───────────────────────────────────────────────
    if (existing.status === CHECK_IN_STATUS.Approved) {
      return NextResponse.json({ success: true });
    }

    // A client can still correct a pending check-in. If they did while the coach
    // was reading, approving would sign off on words nobody has seen.
    if (body.revision !== undefined && body.revision !== checkInRevision(existing)) return changedMeanwhile();

    // ── 5b. Expire unresolved profile-update proposals ─────────────────────
    // Approval must not SILENTLY retire a pending proposal: an 'expired'
    // resolution durably records that it existed and was still pending when
    // the coach approved ('dismissed' would mean seen-and-rejected). Read from
    // the cached analysis — the same source the UI displayed.
    const priorResolutions = parseResolutions(existing.proposalResolutions);
    let cachedProposals: ReturnType<typeof parseProposals> = [];
    if (existing.aiSynthesis) {
      try {
        cachedProposals = parseProposals(
          (JSON.parse(existing.aiSynthesis) as Record<string, unknown>).profileUpdateProposals,
        );
      } catch { /* malformed cache — nothing to expire */ }
    }
    const resolvedIds = new Set(priorResolutions.map((r) => r.questionId));
    const expiredAt = new Date().toISOString();
    const expired = cachedProposals
      .filter((p) => !resolvedIds.has(p.questionId))
      .map((p) => ({ questionId: p.questionId, resolution: 'expired' as const, at: expiredAt }));

    // ── 6. Atomic writes ───────────────────────────────────────────────────
    const approved = await prisma.$transaction(async (tx) => {
      // Always: mark check-in approved and persist AI text. Only if it still says
      // what was read above, and only once: a second click finds it approved.
      const { count } = await tx.checkIn.updateMany({
        where: { id: checkInId, status: { not: CHECK_IN_STATUS.Approved }, ...contentOf(existing) },
        data: {
          aiSynthesis: JSON.stringify({
            coachSummary,
            clientMessage: clientMessage ?? '',
            attention,
          }),
          status: CHECK_IN_STATUS.Approved,
          ...(expired.length > 0 && {
            proposalResolutions:
              [...priorResolutions, ...expired] as unknown as Prisma.InputJsonValue,
          }),
        },
      });

      if (count === 0) return false;

      // Only when the coach confirmed macro targets
      if (confirmedMacros != null) {
        await tx.client.update({
          where: { id: existing.clientId },
          data: {
            targetProtein: Math.round(confirmedMacros.protein),
            targetCarbs:   Math.round(confirmedMacros.carbs),
            targetFats:    Math.round(confirmedMacros.fats),
          },
        });

        await tx.macroHistory.create({
          data: {
            clientId:     existing.clientId,
            protein:      Math.round(confirmedMacros.protein),
            carbs:        Math.round(confirmedMacros.carbs),
            fats:         Math.round(confirmedMacros.fats),
            changeReason: 'Coach approval — AI check-in analysis',
          },
        });
      }
      return true;
    });
    if (!approved) return changedMeanwhile();

    return NextResponse.json({ success: true });

  } catch (err) {
    console.error('[checkin-approve]', err);
    return NextResponse.json(
      { error: 'Failed to approve check-in.' },
      { status: 500 },
    );
  }
}
