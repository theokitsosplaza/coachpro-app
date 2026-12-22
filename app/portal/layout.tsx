import type { Metadata } from 'next'

// The root layout's title and description speak to coaches, so the portal has its
// own. Every coach's clients share these pages before signing in, so no coach's
// name here: the signed-in header shows it.
export const metadata: Metadata = {
  title: 'Check-in',
  description: 'Send your weekly check-in to your coach.',
}

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Pass-through: no <html>/<body> here (the root layout provides them). This
  // layout exists purely to scope the metadata above to portal routes.
  return <>{children}</>
}
