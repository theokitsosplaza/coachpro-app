'use server'

import { after } from 'next/server'
import { redirect } from 'next/navigation'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getClientCoachConfig, verifyClientSession } from '@/lib/dal'
import { analyseLatest } from '@/lib/analysis'
import { typedValues, validateCheckInFormData } from '@/lib/check-in-validation'
import type { CheckInFormErrors } from '@/lib/check-in-validation'
import { CHECK_IN_STATUS } from '@/lib/check-in-status'
import { getDictionary, toLanguage } from '@/lib/i18n/languages'

export async function submitClientCheckIn(
  _prev: CheckInFormErrors,
  formData: FormData,
): Promise<CheckInFormErrors> {
  // clientId is derived entirely from the verified session — never from form data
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
    await prisma.checkIn.create({
      data: {
        clientId: client.id,
        weight: result.weight,
        ...(result.logged ?? { loggedProtein: 0, loggedCarbs: 0, loggedFats: 0 }),
        sleepScore: result.sleepScore,
        fatigueScore: result.fatigueScore,
        cycleAffected: result.cycleAffected,
        clientReflection: result.clientReflection,
        scores: result.scores as Prisma.InputJsonValue,
        status: CHECK_IN_STATUS.Pending,
      },
    })
  } catch (err) {
    console.error('[submitClientCheckIn]', err)
    return { _form: messages.failed, _values: typedValues(formData) }
  }

  // Read it now, not when the coach happens to open it: a client in distress
  // should already be on the board when the coach looks.
  after(() => analyseLatest(client.id))

  redirect('/portal')
}
