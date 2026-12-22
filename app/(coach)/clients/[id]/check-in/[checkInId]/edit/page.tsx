import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import { verifyCoachSession } from '@/lib/dal'
import { CHECK_IN_STATUS } from '@/lib/check-in-status'
import { mergeCoachConfig } from '@/lib/coach-config'
import { parseScores } from '@/lib/scores'
import { parseCoachQuestions, parseAnswerSet, isExplicitlyMale } from '@/lib/questionnaire'
import { CheckInEditForm } from './CheckInEditForm'

// Saving reads the latest check-in again after the response.
export const maxDuration = 60

export default async function EditCheckInPage({
  params,
}: {
  params: Promise<{ id: string; checkInId: string }>
}) {
  const coach = await verifyCoachSession()
  const { id: clientId, checkInId } = await params

  const client = await prisma.client.findUnique({
    where: { id: clientId, coachId: coach.id },
    select: { id: true, name: true, questionnaireAnswers: true },
  })
  if (!client) notFound()

  const checkIn = await prisma.checkIn.findUnique({
    where: { id: checkInId },
    select: {
      id: true,
      clientId: true,
      status: true,
      weight: true,
      loggedProtein: true,
      loggedCarbs: true,
      loggedFats: true,
      sleepScore: true,
      fatigueScore: true,
      cycleAffected: true,
      clientReflection: true,
      changeNote: true,
      scores: true,
      date: true,
    },
  })

  if (!checkIn || checkIn.clientId !== clientId) notFound()

  // Hidden only when Sex is explicitly Male — EXCEPT when this check-in
  // already has the flag set: hiding the control then would silently clear
  // cycleAffected on save. The coach keeps the ability to see and unset it.
  const showCycleFlag =
    !isExplicitlyMale(
      parseCoachQuestions(coach.questionnaire),
      parseAnswerSet(client.questionnaireAnswers),
    ) || checkIn.cycleAffected

  const config = mergeCoachConfig(coach.config)

  return (
    <CheckInEditForm
      nutrition={config.showMacros}
      scores={config.scores}
      clientId={clientId}
      clientName={client.name}
      showCycleFlag={showCycleFlag}
      checkIn={{ ...checkIn, scores: parseScores(checkIn.scores) }}
      wasApproved={checkIn.status === CHECK_IN_STATUS.Approved}
    />
  )
}
