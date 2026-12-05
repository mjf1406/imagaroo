import { createFileRoute } from '@tanstack/react-router'

import { RedactPageHeader } from './-components/RedactPageHeader'
import { RedactPanel } from './-components/RedactPanel'

export const Route = createFileRoute('/redact/')({
  component: RedactImagePage,
})

function RedactImagePage() {
  return (
    <div className="container mx-auto max-w-7xl p-4">
      <RedactPageHeader />
      <RedactPanel />
    </div>
  )
}
