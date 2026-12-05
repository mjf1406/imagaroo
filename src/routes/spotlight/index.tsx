import { createFileRoute } from '@tanstack/react-router'

import { SpotlightPageHeader } from './-components/SpotlightPageHeader'
import { SpotlightPanel } from './-components/SpotlightPanel'

export const Route = createFileRoute('/spotlight/')({
  component: SpotlightImagePage,
})

function SpotlightImagePage() {
  return (
    <div className="container mx-auto p-4 max-w-7xl">
      <SpotlightPageHeader />
      <SpotlightPanel />
    </div>
  )
}
