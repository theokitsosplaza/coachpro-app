import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { rationaleForFinalWarnings } from '@/lib/coach-engine';
import { analyseClient, checkInRevision } from '@/lib/analysis';
import { appendAttentionFlag } from '@/lib/attention-flag';
import {
  parseCoachQuestions,
  parseAnswerSet,
  parseResolutions,
  filterValidProposals,
} from '@/lib/questionnaire';
import { parseScores } from '@/lib/scores';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// ===========================================================================
// GET /api/checkin-analysis?clientId=<id>
// ---------------------------------------------------------------------------
// Runs the full pipeline for a specific client and returns everything the
// AI Check-ins page needs to render: the engine Synthesis (deterministic math)
// and the aiOutput (Claude-written coach summary + client message).
//
// The latest check-in's id is also returned so the Approve button knows
// which row to stamp as "approved" when the coach confirms.
// ===========================================================================

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const coach = await prisma.coach.findUnique({
    where:  { authUserId: data.claims.sub },
    // questionnaire: the coach's CURRENT question list (deleted questions purge
    // from the AI context immediately). config: per-coach dials that gate the
    // prompt — showMacros (omit macro talk) and draftClientMessage (skip the
    // client message field). See lib/questionnaire / lib/coach-config.
    select: { id: true, questionnaire: true, config: true },
  });
  if (!coach) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const clientId = searchParams.get('clientId');

    // ---- 1. Validate the query parameter ----------------------------------
    if (!clientId) {
      return NextResponse.json(
        { error: 'Missing required query parameter: clientId' },
        { status: 400 },
      );
    }

    // ---- 2. Load client + all check-ins -----------------------------------
    // Ascending date order so analyzeClient()'s least-squares slope reads
    // the data chronologically (oldest → newest).
    const row = await prisma.client.findUnique({
      where: { id: clientId },
      // id breaks exact-timestamp ties so "latest"/"previous" are deterministic
      // (date alone left equal timestamps in undefined order).
      include: { checkIns: { orderBy: [{ date: 'asc' }, { id: 'asc' }] } },
    });

    if (!row) {
      return NextResponse.json(
        { error: `Client "${clientId}" not found.` },
        { status: 404 },
      );
    }

    if (row.coachId !== coach.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (row.checkIns.length === 0) {
      return NextResponse.json(
        { error: 'This client has not sent a check-in yet.', code: 'NO_CHECK_INS' },
        { status: 400 },
      );
    }

    // ---- 3. Engine + AI ---------------------------------------------------
    // Usually already done right after the check-in was sent (lib/analysis.ts),
    // in which case this only reads the saved result. A first check-in has no
    // weight trend yet, but its words are read like any other.
    const { clientInput, latest, previous, synthesis, aiOutput } = await analyseClient(coach, row);

    // ---- 6. Merge the reflection attention flag into the coach's flag list --
    // appendAttentionFlag caps severity at 'warning' (see lib/attention-flag).
    // The detail view keeps the engine triage untouched — only the roster board
    // nudges triage to yellow (see app/triage/page.tsx). We also re-express the
    // on-track rationale for the FINAL warning count so the recommendation box
    // never reads "no issues" while the attention flag card is showing.
    // ---- 5b. Server-validate profile-update proposals ---------------------
    // The ONLY path proposals take to the UI: filtered to currently-visible
    // questions (deleted ⇒ dropped), unresolved on this check-in, type-valid;
    // oldValue read from the CURRENT stored snapshot — never the AI's claim,
    // never a cached copy — so the card always shows exactly what the accept
    // handler will validate against.
    const profileProposals = filterValidProposals(
      aiOutput.profileUpdateProposals,
      parseCoachQuestions(coach.questionnaire),
      parseAnswerSet(row.questionnaireAnswers),
      parseResolutions(latest.proposalResolutions),
    );

    const finalFlags = appendAttentionFlag(synthesis.flags, aiOutput.attention);
    const engineWarnings = synthesis.flags.filter((f) => f.severity === 'warning').length;
    const finalWarnings  = finalFlags.filter((f) => f.severity === 'warning').length;
    const responseSynthesis = {
      ...synthesis,
      flags: finalFlags,
      recommendation: {
        ...synthesis.recommendation,
        rationale: rationaleForFinalWarnings(
          synthesis.recommendation.rationale, engineWarnings, finalWarnings,
        ),
      },
    };

    // ---- 7. Return everything the UI needs --------------------------------
    return NextResponse.json({
      clientInput,
      latestCheckInId: latest.id,
      revision: checkInRevision(latest),
      latestCheckIn: {
        date:             latest.date,
        weight:           latest.weight,
        sleepScore:       latest.sleepScore,
        fatigueScore:     latest.fatigueScore,
        status:           latest.status,
        clientReflection: latest.clientReflection,
        changeNote:       latest.changeNote,
        scores:           parseScores(latest.scores),
      },
      previousScores: parseScores(previous?.scores),
      // null on a first check-in: there is nothing to compare with yet.
      previousWeight: previous?.weight ?? null,
      // The FIRST check-in on file (earliest by date) — powers the all-time
      // "since first check-in" context line in the UI. Display-only: the
      // engine never reads it and no verdict derives from it. checkIns[0] is earliest — the query orders
      // ascending with an id tie-break.
      firstCheckIn: {
        date:   row.checkIns[0].date,
        weight: row.checkIns[0].weight,
      },
      synthesis: responseSynthesis,
      aiOutput,
      profileProposals,
      // What this check-in was approved with before it was edited, if it was.
      previousApproval: previousMessage(latest.previousApproval),
    });

  } catch (error) {
    console.error('[checkin-analysis]', error);
    return NextResponse.json(
      { error: 'Analysis pipeline failed.' },
      { status: 500 },
    );
  }
}

/** The client message inside a kept approval, or null when there is none. */
function previousMessage(previousApproval: string | null): string | null {
  if (!previousApproval) return null;
  try {
    const { clientMessage } = JSON.parse(previousApproval) as { clientMessage?: unknown };
    return typeof clientMessage === 'string' && clientMessage ? clientMessage : null;
  } catch {
    return null;
  }
}
