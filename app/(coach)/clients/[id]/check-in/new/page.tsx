import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import { CheckInForm } from './CheckInForm'
import { verifyCoachSession } from '@/lib/dal'
import { mergeCoachConfig } from '@/lib/coach-config'
import { parseScores } from '@/lib/scores'
import { parseCoachQuestions, parseAnswerSet, isExplicitlyMale } from '@/lib/questionnaire'

export default async function NewCheckInPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const coach = await verifyCoachSession();

  const { id } = await params

  const client = await prisma.client.findFirst({
    where: { id, coachId: coach.id },
    include: {
      checkIns: {
        orderBy: [{ date: 'desc' }, { id: 'desc' }],
        take: 1,
      },
    },
  })

  if (!client) notFound()

  const last = client.checkIns[0] ?? null

  // The menstrual-cycle checkbox hides ONLY when the questionnaire's Sex
  // answer is explicitly Male. Unfilled/absent/deleted ⇒ rendered as before.
  const showCycleFlag = !isExplicitlyMale(
    parseCoachQuestions(coach.questionnaire),
    parseAnswerSet(client.questionnaireAnswers),
  )

  const config = mergeCoachConfig(coach.config)

  return (
    <CheckInForm
      nutrition={config.showMacros}
      scores={config.scores}
      clientId={client.id}
      clientName={client.name}
      showCycleFlag={showCycleFlag}
      lastCheckIn={last ? {
        weight:        last.weight,
        loggedProtein: last.loggedProtein,
        loggedCarbs:   last.loggedCarbs,
        loggedFats:    last.loggedFats,
        sleepScore:    last.sleepScore,
        fatigueScore:  last.fatigueScore,
        scores:        parseScores(last.scores),
      } : null}
    />
  )
}
