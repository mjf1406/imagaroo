import { useCallback, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'

import { FileUploadArea } from '../convert/-components/FileUploadArea'
import { ConvertPanel } from '../convert/-components/ConvertPanel'
import { CropPanel } from '../crop/-components/CropPanel'
import { PosterPanel } from '../poster/-components/PosterPanel'
import { RedactPanel } from '../redact/-components/RedactPanel'
import { ReducePanel } from '../reduce/-components/ReducePanel'
import { RemovePanel } from '../remove/-components/RemovePanel'
import { SpotlightPanel } from '../spotlight/-components/SpotlightPanel'
import { LeaveToolDialog } from './-components/LeaveToolDialog'
import { ToolTabs } from './-components/ToolTabs'
import { TransformPageHeader } from './-components/TransformPageHeader'
import { WorkspaceActions } from './-components/WorkspaceActions'
import { WorkspaceImageStrip } from './-components/WorkspaceImageStrip'
import type { ImageFile } from '@/components/ImagePreview'
import type { ToolId } from '@/lib/tools'
import {
  commitWorkspace,
  fileFromBlob,
  initialWorkspaceState,
  toImageFile,
} from '@/lib/workspace'
import type {
  ApplyResult,
  WorkspaceAction,
  WorkspaceState,
} from '@/lib/workspace'

export const Route = createFileRoute('/transform/')({
  component: TransformImagePage,
})

type PendingLeave =
  | { type: 'tab'; id: ToolId }
  | { type: 'select'; id: string }
  | null

function TransformImagePage() {
  const [workspace, setWorkspace] = useState<WorkspaceState>(
    initialWorkspaceState,
  )
  const [tab, setTab] = useState<ToolId>('/convert')
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState<PendingLeave>(null)

  const dispatch = useCallback((action: WorkspaceAction) => {
    setWorkspace((current) => commitWorkspace(current, action))
  }, [])

  const handleDirty = useCallback((next: boolean) => {
    setDirty(next)
  }, [])

  const handleFilesAdded = (newImages: Array<ImageFile>) => {
    dispatch({
      type: 'add',
      images: newImages.map((image) => ({
        id: image.id,
        file: image.file,
        preview: image.preview,
      })),
    })
  }

  const handleApply = useCallback(async (results: Array<ApplyResult>) => {
    const items = results.map((result) => ({
      id: result.id,
      file: fileFromBlob(result.blob, result.name),
      preview: URL.createObjectURL(result.blob),
    }))
    setWorkspace((current) =>
      commitWorkspace(current, { type: 'applyMany', items }),
    )
  }, [])

  const handleReplaceImage = useCallback((file: File) => {
    const preview = URL.createObjectURL(file)
    setWorkspace((current) => {
      const selected = current.images.find(
        (image) => image.id === current.selectedId,
      )
      if (!selected) {
        return commitWorkspace(current, {
          type: 'add',
          images: [
            {
              id: `${Date.now()}-${Math.random()}`,
              file,
              preview,
            },
          ],
        })
      }
      return commitWorkspace(current, {
        type: 'apply',
        id: selected.id,
        file,
        preview,
      })
    })
  }, [])

  const requestTab = (id: ToolId) => {
    if (id === tab) return
    if (dirty) {
      setPending({ type: 'tab', id })
      return
    }
    setTab(id)
  }

  const requestSelect = (id: string) => {
    if (id === workspace.selectedId) return
    if (dirty) {
      setPending({ type: 'select', id })
      return
    }
    dispatch({ type: 'select', id })
  }

  const confirmLeave = () => {
    if (!pending) return
    setDirty(false)
    if (pending.type === 'tab') setTab(pending.id)
    else dispatch({ type: 'select', id: pending.id })
    setPending(null)
  }

  const imageFiles = workspace.images.map(toImageFile)
  const panelProps = {
    images: imageFiles,
    selectedId: workspace.selectedId,
    onFilesAdded: handleFilesAdded,
    onRemove: (id: string) => dispatch({ type: 'remove', id }),
    onFormatChange: (id: string, outputFormat: string | null) =>
      dispatch({ type: 'setFormat', id, outputFormat }),
    onClear: () => dispatch({ type: 'clear' }),
    onApply: handleApply,
    onReplaceImage: handleReplaceImage,
    onDirtyChange: handleDirty,
    hideUpload: true,
  }
  const singleKey = `${tab}:${workspace.selectedId ?? 'none'}`

  return (
    <div className="container mx-auto p-4 max-w-7xl">
      <TransformPageHeader />
      <div className="mb-6">
        <ToolTabs value={tab} onChange={requestTab} />
      </div>
      <div className="mb-6">
        <FileUploadArea onFilesAdded={handleFilesAdded} />
      </div>
      <div className="mb-6">
        <WorkspaceImageStrip
          images={workspace.images}
          selectedId={workspace.selectedId}
          onSelect={requestSelect}
          onRemove={(id) => dispatch({ type: 'remove', id })}
          onUndo={(id) => dispatch({ type: 'undo', id })}
        />
      </div>
      {tab === '/convert' && <ConvertPanel {...panelProps} />}
      {tab === '/crop' && <CropPanel key={singleKey} {...panelProps} />}
      {tab === '/remove' && <RemovePanel {...panelProps} />}
      {tab === '/redact' && <RedactPanel key={singleKey} {...panelProps} />}
      {tab === '/reduce' && <ReducePanel {...panelProps} />}
      {tab === '/spotlight' && (
        <SpotlightPanel key={singleKey} {...panelProps} />
      )}
      {tab === '/poster' && <PosterPanel key={singleKey} {...panelProps} />}
      <div className="mt-6">
        <WorkspaceActions
          images={workspace.images}
          onClear={() => dispatch({ type: 'clear' })}
        />
      </div>
      <LeaveToolDialog
        open={pending !== null}
        onCancel={() => setPending(null)}
        onConfirm={confirmLeave}
      />
    </div>
  )
}
