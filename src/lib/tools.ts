import {
  Eraser,
  ImageIcon,
  LayoutGrid,
  Lightbulb,
  Minimize2,
  ScanFace,
  Scissors,
  type LucideIcon,
} from 'lucide-react'

export type ToolPath =
  | '/convert'
  | '/crop'
  | '/remove'
  | '/redact'
  | '/reduce'
  | '/spotlight'
  | '/poster'

/** Batch tools run on every image. Single tools edit the selected image. Export only downloads. */
export type ToolKind = 'batch' | 'single' | 'export'

export type ToolId = ToolPath

export type Tool = {
  id: ToolId
  path: ToolPath
  title: string
  body: string
  icon: LucideIcon
  accent: string
  kind: ToolKind
}

export const TOOLS: Array<Tool> = [
  {
    id: '/convert',
    path: '/convert',
    title: 'Convert',
    body: 'Convert images between JPG, PNG, and WEBP. Bulk conversion downloads a ZIP.',
    icon: ImageIcon,
    accent: '#3d6cb5',
    kind: 'batch',
  },
  {
    id: '/crop',
    path: '/crop',
    title: 'Crop',
    body: 'Crop by detecting content edges, or draw a crop box on one image.',
    icon: Scissors,
    accent: '#c4a035',
    kind: 'batch',
  },
  {
    id: '/remove',
    path: '/remove',
    title: 'Remove Background',
    body: 'Remove backgrounds in the browser. Quality uses a larger model when WebGPU is available.',
    icon: Eraser,
    accent: '#c44732',
    kind: 'batch',
  },
  {
    id: '/redact',
    path: '/redact',
    title: 'Redact',
    body: 'Find faces or people, click the boxes to cover them, and keep the photo on this computer.',
    icon: ScanFace,
    accent: '#7a2e2e',
    kind: 'single',
  },
  {
    id: '/reduce',
    path: '/reduce',
    title: 'Reduce',
    body: 'Resize images to a smaller width and height while keeping the aspect ratio.',
    icon: Minimize2,
    accent: '#2f6f4e',
    kind: 'batch',
  },
  {
    id: '/spotlight',
    path: '/spotlight',
    title: 'Spotlight',
    body: 'Draw a rectangle or ellipse, add an optional magnifier, and darken or blur the rest.',
    icon: Lightbulb,
    accent: '#5b3d86',
    kind: 'single',
  },
  {
    id: '/poster',
    path: '/poster',
    title: 'Poster',
    body: 'Split an image across pages to print and assemble. Supports A4, A3, and Letter as a PDF.',
    icon: LayoutGrid,
    accent: '#8f3d2c',
    kind: 'export',
  },
]

export const HERO_TOOL_IDS: Array<ToolId> = ['/remove', '/crop', '/spotlight']

export function toolById(id: ToolId): Tool {
  const tool = TOOLS.find((item) => item.id === id)
  if (!tool) {
    throw new Error(`Unknown tool: ${id}`)
  }
  return tool
}
