'use server'

import { after } from 'next/server'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { verifyCoachSession } from '@/lib/dal'
import { deleteOrphanedAuthUser } from '@/lib/auth-user-cleanup'
import { toLanguage } from '@/lib/i18n/languages'
import { analyseLatest } from '@/lib/analysis'
import { mergeCoachConfig } from '@/lib/coach-config'
import { parseTypedNumber } from '@/lib/check-in-validation'
import { CHECK_IN_STATUS } from '@/lib/check-in-status'

export type FormErrors = {
  name?: string
  goal?: string
  currentPhase?: string
  targetProtein?: string
  targetCarbs?: string
  targetFats?: string
  _form?: string
  // Raw field strings preserved on every error path so the form can
  // repopulate exactly what the coach submitted.
  _values?: {
    name: string
    goal: string
    currentPhase: string
    targetProtein: string
    targetCarbs: string
    targetFats: string
    email: string
    phone: string
    language: string
  }
}

type ParsedData = {
  name: string
  goal: string
  currentPhase: string
  // null when the coach does not work with nutrition, so nothing was asked.
  targets: { targetProtein: number; targetCarbs: number; targetFats: number } | null
  email: string | null
  phone: string | null
  language: string
}

const VALID_GOALS  = ['Fat Loss', 'Muscle Gain', 'Maintenance', 'Recomp']
// The approval screen refuses more than this too (app/api/checkin-approve).
const MAX_TARGET_GRAMS = 2000

const VALID_PHASES = ['Cut', 'Bulk', 'Maintenance', 'Not started yet']

function parseAndValidate(
  formData: FormData,
  nutrition: boolean,
): { errors: FormErrors; data?: never } | { errors?: never; data: ParsedData } {
  const name         = ((formData.get('name') as string) ?? '').trim()
  const goal         = formData.get('goal') as string
  const currentPhase = formData.get('currentPhase') as string
  const proteinRaw   = (formData.get('targetProtein') as string) ?? ''
  const carbsRaw     = (formData.get('targetCarbs') as string) ?? ''
  const fatsRaw      = (formData.get('targetFats') as string) ?? ''
  const email        = ((formData.get('email') as string) ?? '').trim().toLowerCase() || null
  const phone        = ((formData.get('phone') as string) ?? '').trim() || null
  // SOFT validation: an unknown code silently falls back to the default —
  // a bad language value must never block a save (see lib/i18n/languages.ts).
  const language     = toLanguage(formData.get('language'))

  const _values = {
    name,
    goal,
    currentPhase,
    targetProtein: proteinRaw,
    targetCarbs:   carbsRaw,
    targetFats:    fatsRaw,
    email:         email ?? '',
    phone:         phone ?? '',
    language,
  }

  const errors: FormErrors = {}

  if (!name) errors.name = 'Name is required.'
  if (!VALID_GOALS.includes(goal))          errors.goal         = 'Please select a goal.'
  if (!VALID_PHASES.includes(currentPhase)) errors.currentPhase = 'Please select a phase.'

  let targets: ParsedData['targets'] = null
  if (nutrition) {
    const targetProtein = parseTypedNumber(proteinRaw)
    const targetCarbs   = parseTypedNumber(carbsRaw)
    const targetFats    = parseTypedNumber(fatsRaw)
    const amountError   = `Enter an amount from 0 to ${MAX_TARGET_GRAMS} g.`

    if (!(targetProtein <= MAX_TARGET_GRAMS)) errors.targetProtein = amountError
    if (!(targetCarbs <= MAX_TARGET_GRAMS))   errors.targetCarbs   = amountError
    if (!(targetFats <= MAX_TARGET_GRAMS))    errors.targetFats    = amountError
    targets = { targetProtein, targetCarbs, targetFats }
  }

  if (Object.keys(errors).length > 0) return { errors: { ...errors, _values } }

  return { data: { name, goal, currentPhase, targets, email, phone, language } }
}

function valuesFromParsed(data: ParsedData): NonNullable<FormErrors['_values']> {
  return {
    name:          data.name,
    goal:          data.goal,
    currentPhase:  data.currentPhase,
    targetProtein: String(data.targets?.targetProtein ?? ''),
    targetCarbs:   String(data.targets?.targetCarbs ?? ''),
    targetFats:    String(data.targets?.targetFats ?? ''),
    email:         data.email ?? '',
    phone:         data.phone ?? '',
    language:      data.language,
  }
}

export async function createClient(
  _prev: FormErrors,
  formData: FormData,
): Promise<FormErrors> {
  const coach = await verifyCoachSession()

  const result = parseAndValidate(formData, mergeCoachConfig(coach.config).showMacros)
  if (result.errors) return result.errors

  const { targets, ...clientFields } = result.data
  let newClientId: string
  try {
    const client = await prisma.client.create({
      data: {
        coachId: coach.id,
        ...clientFields,
        ...(targets ?? { targetProtein: 0, targetCarbs: 0, targetFats: 0 }),
      },
      select: { id: true },
    })
    newClientId = client.id
  } catch (err) {
    console.error('[createClient]', err)
    return {
      _form: 'Something went wrong saving to the database. Please try again.',
      _values: valuesFromParsed(result.data),
    }
  }

  redirect(`/clients/${newClientId}`)
}

export async function updateClient(
  clientId: string,
  _prev: FormErrors,
  formData: FormData,
): Promise<FormErrors> {
  const coach = await verifyCoachSession()

  const result = parseAndValidate(formData, mergeCoachConfig(coach.config).showMacros)
  if (result.errors) return result.errors

  const _values = valuesFromParsed(result.data)

  const current = await prisma.client.findUnique({
    where: { id: clientId, coachId: coach.id },
    select: { email: true, authUserId: true, language: true },
  })
  if (!current) return { _form: 'Client not found.', _values }

  // Compare normalized-to-normalized so a legacy mixed-case email that wasn't
  // actually edited doesn't read as "changed" and needlessly drop the invite link.
  const currentEmailNorm = current.email ? current.email.trim().toLowerCase() : null
  const emailChanged = result.data.email !== currentEmailNorm

  // On an email change the old auth user (bound to the old email) is detached
  // from this client (authUserId -> null). Capture it now so we can delete it
  // AFTER the DB write succeeds — DB-first, so a failed write can never strand a
  // live Client against a deleted auth user.
  const oldAuthUserId = emailChanged ? current.authUserId : null
  // With no target fields on the form, the client's old targets stay.
  const { targets, ...clientFields } = result.data
  const updateData = { ...clientFields, ...targets, ...(emailChanged && { authUserId: null }) }

  // Cached AI output (CheckIn.aiSynthesis) embeds the clientMessage in the
  // client's OLD language, and the analysis route serves the cache without
  // ever re-checking language — so a language change must invalidate it.
  // Only NON-approved check-ins are cleared: approved ones hold the message
  // the coach already reviewed/sent, and rewriting history in a new language
  // would be wrong. Runs in the same transaction as the update so a failed
  // clear can never leave a changed language serving stale-language cache.
  const languageChanged = result.data.language !== current.language

  try {
    await prisma.$transaction([
      prisma.client.update({
        where: { id: clientId, coachId: coach.id },
        data: updateData,
      }),
      ...(languageChanged
        ? [prisma.checkIn.updateMany({
            // Ownership is already verified: the findUnique above scoped
            // clientId to this coach, or we returned before reaching here.
            where: { clientId, status: { not: CHECK_IN_STATUS.Approved } },
            data: { aiSynthesis: null },
          })]
        : []),
    ])
  } catch (err) {
    console.error('[updateClient]', err)
    return {
      _form: 'Something went wrong saving to the database. Please try again.',
      _values,
    }
  }

  // Best-effort cleanup of the now-detached auth user. Never throws (see
  // deleteOrphanedAuthUser) and skips anything still referenced by a Coach, so
  // the redirect below always fires.
  if (oldAuthUserId) {
    await deleteOrphanedAuthUser(oldAuthUserId)
  }

  if (languageChanged) after(() => analyseLatest(clientId))

  redirect(`/clients/${clientId}`)
}
