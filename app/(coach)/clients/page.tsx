import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { UserPlus } from 'lucide-react'
import { verifyCoachSession } from '@/lib/dal'
import { mergeCoachConfig } from '@/lib/coach-config'
import { buttonClass } from '@/components/ui/button'
import { RosterClient } from './RosterClient'

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>
}) {
  const coach = await verifyCoachSession()

  const params = await searchParams
  const view = params.view === 'archived' ? 'archived' : 'active'

  const roster = await prisma.client.findMany({
    where: view === 'archived'
      ? { coachId: coach.id, archivedAt: { not: null } }
      : { coachId: coach.id, archivedAt: null },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 lg:px-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-semibold leading-none tracking-[-0.01em] text-foreground">
            Clients
          </h1>
          <p className="mt-2.5 text-sm text-muted-foreground">
            Your full roster and check-in history
          </p>
        </div>
        {view === 'active' && (
          <Link href="/clients/new" className={buttonClass()}>
            <UserPlus className="h-4 w-4" strokeWidth={2} />
            Add Client
          </Link>
        )}
      </div>

      <RosterClient roster={roster} view={view} nutrition={mergeCoachConfig(coach.config).showMacros} />
    </div>
  )
}
