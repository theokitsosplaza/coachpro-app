import Link from 'next/link'
import { getClientCoachConfig, verifyClientSession } from '@/lib/dal'
import { prisma } from '@/lib/prisma'
import { getDictionary, toLanguage } from '@/lib/i18n/languages'
import { parseScores } from '@/lib/scores'
import { showsCycleQuestion } from '@/lib/questionnaire'
import { PortalCheckInForm } from './PortalCheckInForm'
import { submitClientCheckIn } from './actions'

// The check-in is read by the AI after the response is sent (see actions.ts).
export const maxDuration = 60

export default async function CheckInPage() {
  const client = await verifyClientSession()
  const config = await getClientCoachConfig(client.coachId)
  const language = toLanguage(client.language)
  const t = getDictionary(language).portal.form

  const last = await prisma.checkIn.findFirst({
    where: { clientId: client.id },
    orderBy: [{ date: 'desc' }, { id: 'desc' }],
    select: {
      weight: true, loggedProtein: true, loggedCarbs: true, loggedFats: true,
      sleepScore: true, fatigueScore: true, scores: true,
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-semibold leading-none tracking-[-0.01em] text-foreground">
            {t.title}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{last ? t.prefilled : t.firstTime}</p>
        </div>
        <Link href="/portal" className="shrink-0 text-sm text-muted-foreground transition-colors hover:text-foreground">
          ← {t.back}
        </Link>
      </div>

      <PortalCheckInForm
        submit={submitClientCheckIn}
        defaults={last && { ...last, scores: parseScores(last.scores) }}
        language={language}
        nutrition={config.showMacros}
        scores={config.scores}
        showCycle={showsCycleQuestion(client.questionnaireAnswers)}
      />
    </div>
  )
}
