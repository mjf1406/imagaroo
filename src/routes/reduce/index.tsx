import { createFileRoute } from '@tanstack/react-router'

import { ReduceImagePageHeader } from './-components/ReduceImagePageHeader'
import { ReducePanel } from './-components/ReducePanel'

export const Route = createFileRoute('/reduce/')({
  component: ReduceImagePage,
})

function ReduceImagePage() {
  return (
    <div className="container mx-auto p-4 max-w-7xl">
      <ReduceImagePageHeader />
      <ReducePanel />
    </div>
  )
}
