import { LogOut } from 'lucide-react'
import { verifyClientSession } from '@/lib/dal'
import { prisma } from '@/lib/prisma'
import { signOutClient } from '@/app/portal/actions'
import { getDictionary, toLanguage } from '@/lib/i18n/languages'

export default async function PortalProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const client = await verifyClientSession()
  const coach = await prisma.coach.findUnique({
    where: { id: client.coachId },
    select: { businessName: true, name: true },
  })
  // The client knows their coach's business, not Vimafy.
  const brand = coach?.businessName || coach?.name || 'Vimafy'
  const language = toLanguage(client.language)

  return (
    <div lang={language} className="min-h-screen bg-bg">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border bg-surface-1 px-4 sm:px-6">
        <span className="font-display text-sm font-semibold text-foreground">
          {brand}
        </span>
        <div className="flex items-center gap-3">
          <span className="max-w-[40vw] truncate text-sm text-muted-foreground">{client.name}</span>
          <form action={signOutClient}>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
            >
              <LogOut className="h-3.5 w-3.5" />
              {getDictionary(language).portal.signOut}
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  )
}
