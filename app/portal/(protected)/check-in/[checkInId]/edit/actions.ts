'use server'

import { after } from 'next/server'
import { redirect } from 'next/navigation'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getClientCoachConfig, verifyClientSession } from '@/lib/dal'
import { analyseLatest, forgetReadings } from '@/lib/analysis'
import { typedValues, validateCheckInFormData } from '@/lib/check-in-validation'
import { mergeScores } from '@/lib/scores'
import type { CheckInFormErrors } from '@/lib/check-in-validation'
import { CHECK_IN_STATUS } from '@/lib/check-in-status'
import { getDictionary, toLanguage } from '@/lib/i18n/languages'

export async function updateClientCheckIn(
  checkInId: string,
  _prev: CheckInFormErrors,
  formData: FormData,
): Promise<CheckInFormErrors> {
  const client = await verifyClientSession()
  const config = await getClientCoachConfig(client.coachId)
  const messages = getDictionary(toLanguage(client.language)).portal.errors

  const result = validateCheckInFormData(formData, {
    requireReflection: true,
    nutrition: config.showMacros,
    scores: config.scores,
    messages,
  })
  if (!result.ok) return result.errors

  try {
    const existing = await prisma.checkIn.findFirst({
      where: { id: checkInId, clientId: client.id },
      select: { scores: true },
    })
    if (!existing) return { _form: messages.notFound, _values: typedValues(formData) }

    // Status is part of the match, so a coach approving at this very moment
    // wins: the client can never change what was just approved. The readings go
    // too, because they were about the old numbers and words.
    const [{ count }] = await prisma.$transaction([
      prisma.checkIn.updateMany({
        where: { id: checkInId, clientId: client.id, status: { not: CHECK_IN_STATUS.Approved } },
        data: {
          weight: result.weight,
          ...result.logged,
          sleepScore: result.sleepScore,
          fatigueScore: result.fatigueScore,
          cycleAffected: result.cycleAffected,
          clientReflection: result.clientReflection,
          scores: mergeScores(existing.scores, config.scores, result.scores) as Prisma.InputJsonValue,
        },
      }),
      ...forgetReadings({ id: client.id }),
    ])
    after(() => analyseLatest(client.id))
    if (count === 0) return { _form: messages.locked, _values: typedValues(formData) }
  } catch (err) {
    console.error('[updateClientCheckIn]', err)
    return { _form: messages.failed, _values: typedValues(formData) }
  }

  redirect('/portal')
}
