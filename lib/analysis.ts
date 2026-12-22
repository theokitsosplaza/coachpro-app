import 'server-only'
import type { CheckIn, Client, Coach } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { analyzeClient, type ClientInput, type Synthesis } from '@/lib/coach-engine'
import { generateCoachOutput, type AiCoachOutput } from '@/lib/ai-coach'
import { parseAttentionSignal } from '@/lib/attention-flag'
import { CHECK_IN_STATUS } from '@/lib/check-in-status'
import { mergeCoachConfig, type CoachConfig } from '@/lib/coach-config'
import { parseScores, renderScores } from '@/lib/scores'
import {
  parseAnswerSet,
  parseCoachQuestions,
  parseProposals,
  renderQuestionnaireContext,
  visibleAnswers,
} from '@/lib/questionnaire'

/**
 * One check-in, analysed: the engine's verdict plus what the AI wrote about it.
 * Used by the analysis route when a coach opens a check-in, and by
 * analyseLatest() right after one is sent, so the board already knows.
 */

type AnalysisCoach = Pick<Coach, 'questionnaire' | 'config'>
type ClientWithCheckIns = Client & { checkIns: CheckIn[] }

export function engineInput(client: Client, config: CoachConfig): ClientInput {
  return {
    id: client.id,
    name: client.name,
    goal: client.goal,
    currentPhase: client.currentPhase,
    targetProtein: client.targetProtein,
    targetCarbs: client.targetCarbs,
    targetFats: client.targetFats,
    language: client.language,
    tracksNutrition: config.showMacros,
  }
}

export interface Analysis {
  clientInput: ClientInput
  latest: CheckIn
  /** null on a client's very first check-in. */
  previous: CheckIn | null
  synthesis: Synthesis
  aiOutput: AiCoachOutput
}

/** `client.checkIns` must be oldest first and hold at least one check-in. */
export async function analyseClient(
  coach: AnalysisCoach,
  client: ClientWithCheckIns,
): Promise<Analysis> {
  const config = mergeCoachConfig(coach.config)
  const latest = client.checkIns[client.checkIns.length - 1]
  const previous = client.checkIns[client.checkIns.length - 2] ?? null

  const clientInput = engineInput(client, config)
  const synthesis = analyzeClient(clientInput, client.checkIns)

  const saved = readSavedAnalysis(latest)
  if (saved) return { clientInput, latest, previous, synthesis, aiOutput: saved }

  const questions = parseCoachQuestions(coach.questionnaire)
  const answers = parseAnswerSet(client.questionnaireAnswers)
  // Same rule generateCoachOutput uses: question ids are only shown to the AI
  // when it is allowed to propose a profile change.
  const canPropose =
    visibleAnswers(questions, answers).length > 0 &&
    Boolean(latest.clientReflection.trim() || latest.changeNote?.trim())

  const aiOutput = await generateCoachOutput(
    clientInput,
    synthesis,
    latest.clientReflection,
    previous?.clientReflection,
    renderQuestionnaireContext(questions, answers, canPropose),
    latest.changeNote ?? undefined,
    config.showMacros,
    config.draftClientMessage,
    config.summaryStyle,
    renderScores(config.scores, parseScores(latest.scores), parseScores(previous?.scores)),
  )

  if (aiOutput.generated) await saveAnalysis(latest, aiOutput)
  return { clientInput, latest, previous, synthesis, aiOutput }
}

function readSavedAnalysis(checkIn: CheckIn): AiCoachOutput | null {
  if (!checkIn.aiSynthesis) return null
  try {
    const saved = JSON.parse(checkIn.aiSynthesis) as Record<string, unknown>
    if (typeof saved.coachSummary !== 'string') return null
    return {
      coachSummary: saved.coachSummary,
      clientMessage: typeof saved.clientMessage === 'string' ? saved.clientMessage : '',
      attention: parseAttentionSignal(saved.attention),
      profileUpdateProposals: parseProposals(saved.profileUpdateProposals),
      generated: true,
    }
  } catch (err) {
    console.error('[analysis] unreadable aiSynthesis on check-in', checkIn.id, err)
    return null
  }
}

/**
 * The AI takes seconds, and the check-in can be edited or approved meanwhile.
 * So the result is saved only if the row still says what was analysed, or an
 * old reading would sit on top of new words.
 */
async function saveAnalysis(checkIn: CheckIn, output: AiCoachOutput): Promise<void> {
  await prisma.checkIn.updateMany({
    where: {
      id: checkIn.id,
      aiSynthesis: checkIn.aiSynthesis,
      status: { not: CHECK_IN_STATUS.Approved },
      date: checkIn.date,
      weight: checkIn.weight,
      sleepScore: checkIn.sleepScore,
      fatigueScore: checkIn.fatigueScore,
      loggedProtein: checkIn.loggedProtein,
      loggedCarbs: checkIn.loggedCarbs,
      loggedFats: checkIn.loggedFats,
      cycleAffected: checkIn.cycleAffected,
      clientReflection: checkIn.clientReflection,
      changeNote: checkIn.changeNote,
    },
    data: {
      aiSynthesis: JSON.stringify({
        coachSummary: output.coachSummary,
        clientMessage: output.clientMessage,
        attention: output.attention,
        profileUpdateProposals: output.profileUpdateProposals,
      }),
    },
  })
}

/**
 * Reads a client's latest check-in before the coach opens it, so distress shows
 * on the board by itself. Runs after the response (next/server `after`), and a
 * failure only means the coach waits for the analysis as before.
 */
export async function analyseLatest(clientId: string): Promise<void> {
  try {
    const client = await prisma.client.findUnique({
      where: { id: clientId },
      include: {
        checkIns: { orderBy: [{ date: 'asc' }, { id: 'asc' }] },
        coach: { select: { questionnaire: true, config: true } },
      },
    })
    if (!client || client.archivedAt || client.checkIns.length === 0) return
    await analyseClient(client.coach, client)
  } catch (err) {
    console.error('[analysis] could not read the latest check-in of client', clientId, err)
  }
}

/**
 * Reads every unreviewed check-in of a coach again, after a settings change
 * cleared the saved analyses. Without it the flags would be gone from the board
 * until each client was opened by hand.
 */
export async function analysePending(coachId: string): Promise<void> {
  const clients = await prisma.client.findMany({
    where: { coachId, archivedAt: null },
    select: {
      id: true,
      checkIns: { orderBy: [{ date: 'desc' }, { id: 'desc' }], take: 1, select: { status: true } },
    },
  })
  const waiting = clients.filter((c) => c.checkIns[0]?.status === CHECK_IN_STATUS.Pending)
  for (let i = 0; i < waiting.length; i += 5) {
    await Promise.all(waiting.slice(i, i + 5).map((c) => analyseLatest(c.id)))
  }
}
