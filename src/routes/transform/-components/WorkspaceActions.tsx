import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { createZip, downloadBlob } from '@/lib/zip-utils'
import type { WorkspaceImage } from '@/lib/workspace'

function uniqueNames(files: Array<{ name: string; blob: Blob }>) {
  const used = new Set<string>()
  return files.map((file) => {
    let name = file.name
    if (used.has(name)) {
      const dot = name.lastIndexOf('.')
      const base = dot > 0 ? name.slice(0, dot) : name
      const ext = dot > 0 ? name.slice(dot) : ''
      let index = 2
      while (used.has(`${base}-${index}${ext}`)) index += 1
      name = `${base}-${index}${ext}`
    }
    used.add(name)
    return { name, blob: file.blob }
  })
}

export function WorkspaceActions({
  images,
  onClear,
}: {
  images: Array<WorkspaceImage>
  onClear: () => void
}) {
  const [downloading, setDownloading] = useState(false)

  const handleDownload = async () => {
    if (images.length === 0) return
    setDownloading(true)
    try {
      const files = uniqueNames(
        images.map((image) => ({
          name: image.file.name,
          blob: image.file,
        })),
      )
      if (files.length === 1) {
        downloadBlob(files[0].blob, files[0].name)
      } else {
        const zip = await createZip(files)
        downloadBlob(zip, 'transformed-images.zip')
      }
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="flex gap-4">
      <Button
        type="button"
        size="lg"
        className="flex-1"
        disabled={downloading || images.length === 0}
        onClick={() => {
          void handleDownload()
        }}
      >
        {downloading ? <Loader2 className="animate-spin" /> : <Download />}
        Download all
        {images.length > 1 ? ` (${images.length} files)` : ''}
      </Button>
      <Button
        type="button"
        size="lg"
        variant="outline"
        disabled={downloading || images.length === 0}
        onClick={onClear}
      >
        Clear
      </Button>
    </div>
  )
}
