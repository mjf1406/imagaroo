import { createFileRoute } from '@tanstack/react-router'

import { CropImagePageHeader } from './-components/CropImagePageHeader'
import { CropPanel } from './-components/CropPanel'

export const Route = createFileRoute('/crop/')({
  component: CropImagePage,
})

function CropImagePage() {
  return (
    <div className="container mx-auto p-4 max-w-7xl">
      <CropImagePageHeader />
      <CropPanel />
    </div>
  )
}
