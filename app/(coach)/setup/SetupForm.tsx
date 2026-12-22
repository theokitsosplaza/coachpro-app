'use client'

import { useRouter } from 'next/navigation'
import { CoachConfigForm } from '@/components/coach-config-form'
import type { CoachConfig } from '@/lib/coach-config'

export function SetupForm({ initialConfig }: { initialConfig: CoachConfig }) {
  const router = useRouter()
  return (
    <CoachConfigForm
      initialConfig={initialConfig}
      saveLabel="Save and go to the dashboard"
      onSaved={() => router.push('/')}
    />
  )
}
