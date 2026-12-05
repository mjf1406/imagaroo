import { useState } from 'react'
import { Download, Loader2, ScanSearch, Undo2 } from 'lucide-react'

import type { RedactOutputFormat, RedactRegion } from '@/lib/face-redaction'
import { renderRedacted } from '@/lib/face-redaction'
import type { ImageFile } from '@/components/ImagePreview'
import { Button } from '@/components/ui/button'
import { deliverResults } from '@/lib/workspace'
import type { ApplyResult } from '@/lib/workspace'

function redactFilename(originalName: string, format: RedactOutputFormat) {
  const dot = originalName.lastIndexOf('.')
  const base = dot > 0 ? originalName.slice(0, dot) : originalName
  const ext = format === 'jpg' ? 'jpg' : format
  return `${base}-redacted.${ext}`
}

interface RedactActionsProps {
  image: ImageFile | null
  regions: Array<RedactRegion>
  padding: number
  color: string
  outputFormat: RedactOutputFormat
  busy: boolean
  canUndo: boolean
  status: string | null
  error: string | null
  summary: string | null
  onDetect: () => void
  onRedactAll: () => void
  onClearAll: () => void
  onUndo: () => void
  onApply?: (results: Array<ApplyResult>) => void | Promise<void>
}

export function RedactActions({
  image,
  regions,
  padding,
  color,
  outputFormat,
  busy,
  canUndo,
  status,
  error,
  summary,
  onDetect,
  onRedactAll,
  onClearAll,
  onUndo,
  onApply,
}: RedactActionsProps) {
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const covered = regions.filter((region) => region.redacted)
  const canDownload =
    image !== null && covered.length > 0 && !busy && !exporting

  const handleDownload = async () => {
    if (!image || covered.length === 0) return
    setExporting(true)
    setExportError(null)
    try {
      const blob = await renderRedacted(image.file, covered, {
        padding,
        color,
        format: outputFormat,
      })
      await deliverResults(
        [
          {
            id: image.id,
            blob,
            name: redactFilename(image.file.name, outputFormat),
          },
        ],
        {
          zipName: 'redacted-images.zip',
          onApply,
          onClear: () => {},
        },
      )
    } catch (caught) {
      setExportError(
        caught instanceof Error ? caught.message : 'Could not save the image',
      )
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-3">
      <Button
        type="button"
        className="w-full"
        disabled={image === null || busy}
        onClick={onDetect}
      >
        {busy ? <Loader2 className="animate-spin" /> : <ScanSearch />}
        {busy ? 'Scanning' : 'Detect'}
      </Button>
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={!regions.some((region) => !region.redacted)}
          onClick={onRedactAll}
        >
          Redact all
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={regions.length === 0}
          onClick={onClearAll}
        >
          Clear all
        </Button>
      </div>
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={!canUndo}
        onClick={onUndo}
      >
        <Undo2 />
        Undo
      </Button>
      <Button
        type="button"
        className="w-full"
        disabled={!canDownload}
        onClick={() => {
          void handleDownload()
        }}
      >
        {exporting ? <Loader2 className="animate-spin" /> : <Download />}
        {onApply ? 'Apply' : 'Download'}
      </Button>
      {status ? (
        <p className="text-sm text-muted-foreground">{status}</p>
      ) : null}
      {summary ? (
        <p className="text-sm text-muted-foreground">{summary}</p>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {exportError ? (
        <p className="text-sm text-destructive">{exportError}</p>
      ) : null}
      <p className="text-xs text-muted-foreground">
        Face detection uses InsightFace SCRFD, which is for non-commercial use.
      </p>
    </div>
  )
}
