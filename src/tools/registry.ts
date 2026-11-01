import {
  Combine,
  Scissors,
  LayoutGrid,
  ImagePlus,
  Images,
  FileText,
  Minimize2,
  Hash,
  Stamp,
  PenLine,
  Crop,
  Tags,
  type LucideIcon,
} from 'lucide-react'

export type ToolCategory = 'Organize' | 'Convert' | 'Edit' | 'Optimize'

export interface ToolDefinition {
  id: string
  path: string
  name: string
  description: string
  category: ToolCategory
  icon: LucideIcon
  acceptsPdf?: boolean
  ready?: boolean
}

export const TOOLS: ToolDefinition[] = [
  {
    id: 'merge',
    path: '/merge',
    name: 'Merge PDF',
    description: 'Combine multiple PDFs',
    category: 'Organize',
    icon: Combine,
    acceptsPdf: true,
    ready: false,
  },
  {
    id: 'split',
    path: '/split',
    name: 'Split & Extract',
    description: 'Extract pages or split',
    category: 'Organize',
    icon: Scissors,
    acceptsPdf: true,
    ready: false,
  },
  {
    id: 'organize',
    path: '/organize',
    name: 'Organize Pages',
    description: 'Reorder, rotate, delete',
    category: 'Organize',
    icon: LayoutGrid,
    acceptsPdf: true,
    ready: false,
  },
  {
    id: 'images-to-pdf',
    path: '/images-to-pdf',
    name: 'Images to PDF',
    description: 'Convert JPG or PNG to PDF',
    category: 'Convert',
    icon: ImagePlus,
    acceptsPdf: false,
    ready: false,
  },
  {
    id: 'pdf-to-images',
    path: '/pdf-to-images',
    name: 'PDF to Images',
    description: 'Export pages as PNG or JPG',
    category: 'Convert',
    icon: Images,
    acceptsPdf: true,
    ready: false,
  },
  {
    id: 'extract-text',
    path: '/extract-text',
    name: 'Extract Text',
    description: 'Copy or save text as TXT',
    category: 'Convert',
    icon: FileText,
    acceptsPdf: true,
    ready: false,
  },
  {
    id: 'sign',
    path: '/sign',
    name: 'Sign PDF',
    description: 'Draw, type, or place signature',
    category: 'Edit',
    icon: PenLine,
    acceptsPdf: true,
    ready: false,
  },
  {
    id: 'page-numbers',
    path: '/page-numbers',
    name: 'Page Numbers',
    description: 'Add page numbers',
    category: 'Edit',
    icon: Hash,
    acceptsPdf: true,
    ready: false,
  },
  {
    id: 'watermark',
    path: '/watermark',
    name: 'Watermark',
    description: 'Add text or image overlay',
    category: 'Edit',
    icon: Stamp,
    acceptsPdf: true,
    ready: false,
  },
  {
    id: 'crop',
    path: '/crop',
    name: 'Crop Pages',
    description: 'Trim page margins',
    category: 'Edit',
    icon: Crop,
    acceptsPdf: true,
    ready: false,
  },
  {
    id: 'metadata',
    path: '/metadata',
    name: 'Metadata',
    description: 'View or edit PDF info',
    category: 'Edit',
    icon: Tags,
    acceptsPdf: true,
    ready: false,
  },
  {
    id: 'compress',
    path: '/compress',
    name: 'Compress PDF',
    description: 'Reduce PDF file size',
    category: 'Optimize',
    icon: Minimize2,
    acceptsPdf: true,
    ready: false,
  },
]

export const TOOL_CATEGORIES: ToolCategory[] = ['Organize', 'Convert', 'Edit', 'Optimize']
