import { createFileRoute } from '@tanstack/react-router'

import { PosterPageHeader } from './-components/PosterPageHeader'
import { PosterPanel } from './-components/PosterPanel'

export const Route = createFileRoute('/poster/')({
  component: PosterPage,
})

function PosterPage() {
  return (
    <div className="container mx-auto p-4 max-w-7xl">
      <PosterPageHeader />
      <PosterPanel />
    </div>
  )
}
