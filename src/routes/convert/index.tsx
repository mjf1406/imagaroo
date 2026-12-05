import { createFileRoute } from '@tanstack/react-router'

import { ConvertImagePageHeader } from './-components/ConvertImagePageHeader'
import { ConvertPanel } from './-components/ConvertPanel'

export const Route = createFileRoute('/convert/')({
  component: ConvertImagePage,
})

function ConvertImagePage() {
  return (
    <div className="container mx-auto p-4 max-w-7xl">
      <ConvertImagePageHeader />
      <ConvertPanel />
    </div>
  )
}
