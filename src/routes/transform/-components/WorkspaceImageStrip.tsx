import { Undo2, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { WorkspaceImage } from '@/lib/workspace'
import { cn } from '@/lib/utils'

export function WorkspaceImageStrip({
  images,
  selectedId,
  onSelect,
  onRemove,
  onUndo,
}: {
  images: Array<WorkspaceImage>
  selectedId: string | null
  onSelect: (id: string) => void
  onRemove: (id: string) => void
  onUndo: (id: string) => void
}) {
  if (images.length === 0) return null

  return (
    <div className="flex gap-3 overflow-x-auto pb-1">
      {images.map((image) => {
        const selected = image.id === selectedId
        return (
          <div
            key={image.id}
            className={cn(
              'w-28 shrink-0 rounded-md border p-1',
              selected ? 'border-primary' : 'border-border',
            )}
          >
            <button
              type="button"
              onClick={() => onSelect(image.id)}
              className="block w-full rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <img
                src={image.preview}
                alt={image.file.name}
                className="aspect-square w-full rounded-sm bg-muted object-contain"
              />
            </button>
            <p className="mt-1 truncate text-xs" title={image.file.name}>
              {image.file.name}
            </p>
            <div className="mt-1 flex gap-1">
              <Button
                type="button"
                size="xs"
                variant="ghost"
                disabled={image.history.length === 0}
                onClick={() => onUndo(image.id)}
              >
                <Undo2 />
                Undo
              </Button>
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => onRemove(image.id)}
                aria-label={`Remove ${image.file.name}`}
              >
                <X />
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
