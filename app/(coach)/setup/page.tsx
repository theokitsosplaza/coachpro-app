import Link from 'next/link'
import { verifyCoachSession } from '@/lib/dal'
import { mergeCoachConfig } from '@/lib/coach-config'
import { SetupForm } from './SetupForm'

// Saving reads every open check-in again after the response (settings/actions.ts).
export const maxDuration = 60

export default async function SetupPage() {
  const coach = await verifyCoachSession()

  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-semibold leading-tight tracking-[-0.01em] text-text">
            Set up Vimafy for how you coach
          </h1>
          <p className="mt-2 text-sm text-muted-1">
            Five questions, about a minute. Everything can be changed later in Settings.
          </p>
        </div>
        <Link href="/" className="mt-2 shrink-0 text-sm text-muted-2 transition-colors hover:text-text">
          Later
        </Link>
      </div>
      <SetupForm initialConfig={mergeCoachConfig(coach.config)} />
    </div>
  )
}
