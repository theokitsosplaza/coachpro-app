import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getClientCoachConfig, verifyClientSession } from '@/lib/dal'
import { CHECK_IN_STATUS } from '@/lib/check-in-status'
import { formatDate, getDictionary, toLanguage } from '@/lib/i18n/languages'
import { parseScores } from '@/lib/scores'
import { showsCycleQuestion } from '@/lib/questionnaire'
import { PortalCheckInForm } from '../../PortalCheckInForm'
import { updateClientCheckIn } from './actions'

export const maxDuration = 60

export default async function EditCheckInPage({
  params,
}: {
  params: Promise<{ checkInId: string }>
}) {
  const client = await verifyClientSession()
  const { checkInId } = await params

  const checkIn = await prisma.checkIn.findFirst({ where: { id: checkInId, clientId: client.id } })
  if (!checkIn) notFound()
  if (checkIn.status === CHECK_IN_STATUS.Approved) redirect('/portal')

  const config = await getClientCoachConfig(client.coachId)
  const language = toLanguage(client.language)
  const t = getDictionary(language).portal.form

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-semibold leading-none tracking-[-0.01em] text-foreground">
            {t.editTitle}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t.editIntro(formatDate(checkIn.date, language, 'long'))}
          </p>
        </div>
        <Link href="/portal" className="shrink-0 text-sm text-muted-foreground transition-colors hover:text-foreground">
          ← {t.back}
        </Link>
      </div>

      <PortalCheckInForm
        submit={updateClientCheckIn.bind(null, checkIn.id)}
        defaults={{
          weight: checkIn.weight,
          loggedProtein: checkIn.loggedProtein,
          loggedCarbs: checkIn.loggedCarbs,
          loggedFats: checkIn.loggedFats,
          sleepScore: checkIn.sleepScore,
          fatigueScore: checkIn.fatigueScore,
          scores: parseScores(checkIn.scores),
          cycleAffected: checkIn.cycleAffected,
          clientReflection: checkIn.clientReflection,
        }}
        language={language}
        nutrition={config.showMacros}
        scores={config.scores}
        // Hiding a ticked box would untick it on save.
        showCycle={showsCycleQuestion(client.questionnaireAnswers) || checkIn.cycleAffected}
        isEdit
      />
    </div>
  )
}
