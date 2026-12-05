import { createFileRoute } from '@tanstack/react-router'

import { RemoveImagePageHeader } from './-components/RemoveImagePageHeader'
import { RemovePanel } from './-components/RemovePanel'

export const Route = createFileRoute('/remove/')({
  component: RemoveImagePage,
})

function RemoveImagePage() {
  return (
    <div className="container mx-auto p-4 max-w-7xl">
      <RemoveImagePageHeader />
      <RemovePanel />
    </div>
  )
}
