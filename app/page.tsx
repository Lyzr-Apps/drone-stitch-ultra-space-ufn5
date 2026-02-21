'use client'

import React, { useState, useRef, useCallback, useEffect } from 'react'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'
import type { AIAgentResponse } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Skeleton } from '@/components/ui/skeleton'

import { RiFlightTakeoffLine, RiDashboardLine, RiAddCircleLine, RiImageLine, RiSearchLine, RiUploadCloud2Line, RiDeleteBinLine, RiArrowUpLine, RiArrowDownLine, RiCheckLine, RiCloseLine, RiAlertLine, RiInformationLine, RiDownloadLine, RiArrowLeftLine, RiZoomInLine, RiZoomOutLine, RiRefreshLine, RiTimeLine, RiDragMoveLine, RiSettings3Line, RiLoader4Line, RiEyeLine, RiFileListLine, RiStarLine, RiFilterLine, RiSortAsc, RiFolder3Line, RiErrorWarningLine, RiCheckboxCircleLine, RiMapPinLine } from 'react-icons/ri'

// --- Constants ---
const PHOTO_ANALYSIS_AGENT_ID = '69994d30989b4f2ac3c26c65'
const STITCH_QUALITY_AGENT_ID = '69994d30fc4ac560ff186394'

// --- Types ---
type Screen = 'dashboard' | 'upload' | 'results'
type ProjectStatus = 'uploading' | 'analyzing' | 'analyzed' | 'stitching' | 'evaluating' | 'complete' | 'failed'
type SortBy = 'date' | 'name' | 'status'

interface PhotoFile {
  file: File | null
  name: string
  preview: string
  included: boolean
  gpsLat: number
  gpsLng: number
  altitude: number
  order: number
}

interface ProjectSettings {
  resolution: number
  blendMode: string
  outputFormat: string
}

interface Project {
  id: string
  name: string
  createdAt: string
  photos: PhotoFile[]
  analysisResult: any | null
  stitchQualityResult: any | null
  status: ProjectStatus
  qualityScore: number | null
  settings: ProjectSettings
}

// --- Interfaces for Response Data ---
interface AlignmentItem {
  order: number
  filename: string
  gps_lat: number
  gps_lng: number
  altitude_m: number
  camera_angle: string
  overlap_percent: number
  quality_score: number
  quality_status: string
}

interface FlaggedIssue {
  filename: string
  issue_type: string
  severity: string
  description: string
  recommendation: string
}

interface OverallAnalysis {
  total_photos: number
  avg_overlap: number
  coverage_quality: string
  recommended_blend_mode: string
  estimated_output_resolution: string
  alignment_confidence: number
  summary: string
}

interface PhotoAnalysisResponse {
  alignment_sequence: AlignmentItem[]
  flagged_issues: FlaggedIssue[]
  overall_analysis: OverallAnalysis
}

interface CategoryScores {
  seam_quality: number
  color_consistency: number
  resolution_preservation: number
  alignment_accuracy: number
  overall_blending: number
}

interface Artifact {
  type: string
  location: string
  severity: string
  description: string
  fix_suggestion: string
}

interface Recommendation {
  priority: string
  category: string
  action: string
  expected_improvement: string
}

interface StitchQualityResponse {
  quality_score: number
  grade: string
  category_scores: CategoryScores
  artifacts: Artifact[]
  recommendations: Recommendation[]
  summary: string
}

// --- Sample Data ---
function generateSampleProjects(): Project[] {
  return [
    {
      id: 'proj-001',
      name: 'Farm Survey - North Field',
      createdAt: '2025-11-15T10:30:00Z',
      photos: [],
      analysisResult: null,
      stitchQualityResult: null,
      status: 'complete',
      qualityScore: 87,
      settings: { resolution: 100, blendMode: 'multiband', outputFormat: 'TIFF' }
    },
    {
      id: 'proj-002',
      name: 'Construction Site Alpha',
      createdAt: '2025-11-14T14:20:00Z',
      photos: [],
      analysisResult: null,
      stitchQualityResult: null,
      status: 'analyzed',
      qualityScore: null,
      settings: { resolution: 75, blendMode: 'linear', outputFormat: 'JPEG' }
    },
    {
      id: 'proj-003',
      name: 'Coastal Mapping Q4',
      createdAt: '2025-11-10T09:00:00Z',
      photos: [],
      analysisResult: null,
      stitchQualityResult: null,
      status: 'failed',
      qualityScore: null,
      settings: { resolution: 100, blendMode: 'feather', outputFormat: 'PNG' }
    },
  ]
}

function generateSamplePhotos(): PhotoFile[] {
  const baseLat = 37.7749
  const baseLng = -122.4194
  return Array.from({ length: 12 }, (_, i) => ({
    file: null,
    name: `DJI_${String(i + 1).padStart(4, '0')}.jpg`,
    preview: '',
    included: true,
    gpsLat: baseLat + (Math.random() - 0.5) * 0.005,
    gpsLng: baseLng + (Math.random() - 0.5) * 0.005,
    altitude: 80 + Math.random() * 70,
    order: i + 1,
  }))
}

function generateSampleAnalysis(): PhotoAnalysisResponse {
  return {
    alignment_sequence: Array.from({ length: 12 }, (_, i) => ({
      order: i + 1,
      filename: `DJI_${String(i + 1).padStart(4, '0')}.jpg`,
      gps_lat: 37.7749 + (i * 0.0003),
      gps_lng: -122.4194 + (i * 0.0004),
      altitude_m: 100 + Math.floor(Math.random() * 30),
      camera_angle: i % 3 === 0 ? 'oblique-15' : 'nadir',
      overlap_percent: 65 + Math.floor(Math.random() * 20),
      quality_score: 75 + Math.floor(Math.random() * 20),
      quality_status: i === 4 ? 'warning' : i === 9 ? 'poor' : 'good'
    })),
    flagged_issues: [
      { filename: 'DJI_0005.jpg', issue_type: 'motion_blur', severity: 'high', description: 'Significant motion blur detected, likely due to wind gusts during capture.', recommendation: 'Recapture this section or use adjacent frames for interpolation.' },
      { filename: 'DJI_0010.jpg', issue_type: 'underexposure', severity: 'medium', description: 'Image is underexposed by approximately 1.5 stops.', recommendation: 'Apply exposure compensation in pre-processing before stitching.' },
      { filename: 'DJI_0003.jpg', issue_type: 'low_overlap', severity: 'low', description: 'Overlap with adjacent frame is only 52%, below recommended 60% minimum.', recommendation: 'Consider capturing additional fill-in shots for this gap.' },
    ],
    overall_analysis: {
      total_photos: 12,
      avg_overlap: 72.5,
      coverage_quality: 'good',
      recommended_blend_mode: 'multiband',
      estimated_output_resolution: '8192x6144',
      alignment_confidence: 0.89,
      summary: '12 drone photos analyzed with 72.5% average overlap. Coverage quality is good. 3 photos flagged for quality issues. Recommended alignment sequence optimized for geographic continuity.'
    }
  }
}

function generateSampleStitchQuality(): StitchQualityResponse {
  return {
    quality_score: 78,
    grade: 'Good',
    category_scores: { seam_quality: 72, color_consistency: 85, resolution_preservation: 80, alignment_accuracy: 76, overall_blending: 82 },
    artifacts: [
      { type: 'seam_line', location: 'upper-right quadrant, between photos 3 and 4', severity: 'medium', description: 'Visible seam line where exposure differs between adjacent source photos.', fix_suggestion: 'Apply gradient feathering with a wider blend zone or use exposure compensation before stitching.' },
      { type: 'ghosting', location: 'center, near photo 6 overlap', severity: 'low', description: 'Minor ghosting artifact from moving vegetation between captures.', fix_suggestion: 'Use anti-ghosting mask during blending step.' },
    ],
    recommendations: [
      { priority: 'high', category: 'seam_quality', action: 'Increase blend zone width from 50px to 120px in overlap regions.', expected_improvement: 'Seam visibility reduction by approximately 40%.' },
      { priority: 'medium', category: 'color_consistency', action: 'Apply global color equalization before stitching.', expected_improvement: 'Color consistency score improvement of 5-8 points.' },
      { priority: 'low', category: 'resolution_preservation', action: 'Use Lanczos resampling instead of bilinear for warping step.', expected_improvement: 'Sharper details in warped regions, ~3 point improvement.' },
    ],
    summary: 'The stitched output scores 78/100 (Good). Color consistency is strong at 85/100. Primary areas for improvement are seam quality (72/100) and alignment accuracy (76/100). 2 artifacts identified, with 1 medium-severity seam issue. Recommended actions focus on widening blend zones and applying exposure normalization.'
  }
}

// --- Helpers ---
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-base mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-xs">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-xs">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-xs">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return dateStr
  }
}

function severityColor(severity: string): string {
  const s = (severity ?? '').toLowerCase()
  if (s === 'high') return 'bg-destructive text-destructive-foreground'
  if (s === 'medium') return 'bg-orange-500 text-white'
  return 'bg-accent text-accent-foreground'
}

function statusColor(status: string): string {
  const s = (status ?? '').toLowerCase()
  if (s === 'complete') return 'bg-accent text-accent-foreground'
  if (s === 'failed') return 'bg-destructive text-destructive-foreground'
  if (s === 'analyzing' || s === 'stitching' || s === 'evaluating' || s === 'uploading') return 'bg-primary text-primary-foreground'
  if (s === 'analyzed') return 'bg-blue-500 text-white'
  return 'bg-muted text-muted-foreground'
}

function qualityStatusColor(status: string): string {
  const s = (status ?? '').toLowerCase()
  if (s === 'good') return 'text-green-600'
  if (s === 'warning') return 'text-orange-500'
  if (s === 'poor') return 'text-red-500'
  return 'text-muted-foreground'
}

function gradeColor(grade: string): string {
  const g = (grade ?? '').toLowerCase()
  if (g === 'excellent' || g === 'a') return 'text-green-600'
  if (g === 'good' || g === 'b') return 'text-blue-600'
  if (g === 'fair' || g === 'c') return 'text-orange-500'
  return 'text-red-500'
}

function generateId(): string {
  return 'proj-' + Math.random().toString(36).substring(2, 9)
}

// --- Error Boundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-sm text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Score Gauge Component ---
function ScoreGauge({ score, size = 120, label }: { score: number; size?: number; label?: string }) {
  const safeScore = typeof score === 'number' ? score : 0
  const radius = (size - 16) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (safeScore / 100) * circumference
  const color = safeScore >= 80 ? 'hsl(160, 65%, 40%)' : safeScore >= 60 ? 'hsl(35, 80%, 50%)' : 'hsl(0, 70%, 50%)'

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth="8" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" className="transition-all duration-700" />
      </svg>
      <div className="absolute flex flex-col items-center justify-center" style={{ width: size, height: size }}>
        <span className="text-2xl font-bold">{safeScore}</span>
        <span className="text-[10px] text-muted-foreground">/100</span>
      </div>
      {label && <span className="text-xs text-muted-foreground mt-1">{label}</span>}
    </div>
  )
}

// --- Category Bar Component ---
function CategoryBar({ label, value, max = 100 }: { label: string; value: number; max?: number }) {
  const safeVal = typeof value === 'number' ? value : 0
  const pct = Math.min(100, (safeVal / max) * 100)
  const barColor = safeVal >= 80 ? 'bg-accent' : safeVal >= 60 ? 'bg-orange-500' : 'bg-destructive'

  return (
    <div className="space-y-0.5">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{safeVal}</span>
      </div>
      <div className="h-2 bg-muted rounded-sm overflow-hidden">
        <div className={cn('h-full rounded-sm transition-all duration-500', barColor)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

// --- GPS Mini Map ---
function GPSMiniMap({ photos }: { photos: AlignmentItem[] }) {
  const items = Array.isArray(photos) ? photos : []
  if (items.length === 0) return null

  const lats = items.map(p => p.gps_lat)
  const lngs = items.map(p => p.gps_lng)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  const latRange = maxLat - minLat || 0.001
  const lngRange = maxLng - minLng || 0.001

  return (
    <div className="relative w-full h-40 bg-muted border border-border rounded-sm overflow-hidden">
      <div className="absolute top-1 left-1 text-[9px] text-muted-foreground flex items-center gap-1">
        <RiMapPinLine className="w-3 h-3" /> GPS Coverage
      </div>
      {items.map((p, i) => {
        const x = ((p.gps_lng - minLng) / lngRange) * 80 + 10
        const y = (1 - (p.gps_lat - minLat) / latRange) * 80 + 10
        const isGood = (p.quality_status ?? '').toLowerCase() === 'good'
        return (
          <div key={i} className="absolute" style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}>
            <div className={cn('w-3 h-3 rounded-full border border-white', isGood ? 'bg-accent' : 'bg-orange-500')} title={`${p.filename}: ${p.gps_lat.toFixed(4)}, ${p.gps_lng.toFixed(4)}`} />
            <span className="text-[8px] text-muted-foreground absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap">{p.order}</span>
          </div>
        )
      })}
    </div>
  )
}

// --- Main Page ---
export default function Page() {
  // Navigation
  const [screen, setScreen] = useState<Screen>('dashboard')
  const [sampleDataOn, setSampleDataOn] = useState(false)

  // Projects
  const [projects, setProjects] = useState<Project[]>([])
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortBy>('date')

  // Upload state
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Agent states
  const [analyzing, setAnalyzing] = useState(false)
  const [stitching, setStitching] = useState(false)
  const [evaluating, setEvaluating] = useState(false)
  const [stitchProgress, setStitchProgress] = useState(0)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [agentError, setAgentError] = useState<string | null>(null)

  // Export dialog
  const [exportOpen, setExportOpen] = useState(false)
  const [exportFormat, setExportFormat] = useState('TIFF')
  const [exportResolution, setExportResolution] = useState([100])
  const [exportFilename, setExportFilename] = useState('')

  // Sample data toggle effect
  useEffect(() => {
    if (sampleDataOn) {
      const sampleProjects = generateSampleProjects()
      setProjects(sampleProjects)
    } else {
      setProjects(prev => prev.filter(p => !p.id.startsWith('proj-00')))
    }
  }, [sampleDataOn])

  // Active project getter
  const activeProject = projects.find(p => p.id === activeProjectId) ?? null

  // Update project helper
  const updateProject = useCallback((id: string, updates: Partial<Project>) => {
    setProjects(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p))
  }, [])

  // --- Handlers ---
  const handleNewProject = () => {
    const newProject: Project = {
      id: generateId(),
      name: 'Untitled Project',
      createdAt: new Date().toISOString(),
      photos: [],
      analysisResult: null,
      stitchQualityResult: null,
      status: 'uploading',
      qualityScore: null,
      settings: { resolution: 100, blendMode: 'multiband', outputFormat: 'TIFF' }
    }
    setProjects(prev => [newProject, ...prev])
    setActiveProjectId(newProject.id)
    setScreen('upload')
    setAgentError(null)
  }

  const handleSelectProject = (project: Project) => {
    setActiveProjectId(project.id)
    setAgentError(null)
    if (project.status === 'complete' && project.stitchQualityResult) {
      setScreen('results')
    } else if (project.analysisResult || project.photos.length > 0) {
      setScreen('upload')
    } else {
      setScreen('upload')
    }
  }

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragOver(false)
    if (!activeProjectId) return
    const files = Array.from(e.dataTransfer.files).filter(f => /\.(jpg|jpeg|png|tiff|tif|dng)$/i.test(f.name))
    addPhotos(files)
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeProjectId || !e.target.files) return
    const files = Array.from(e.target.files).filter(f => /\.(jpg|jpeg|png|tiff|tif|dng)$/i.test(f.name))
    addPhotos(files)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const addPhotos = (files: File[]) => {
    if (!activeProjectId) return
    const baseLat = 37.7749 + (Math.random() - 0.5) * 0.01
    const baseLng = -122.4194 + (Math.random() - 0.5) * 0.01
    const currentProject = projects.find(p => p.id === activeProjectId)
    const existingCount = currentProject?.photos?.length ?? 0

    const newPhotos: PhotoFile[] = files.map((f, i) => ({
      file: f,
      name: f.name,
      preview: URL.createObjectURL(f),
      included: true,
      gpsLat: baseLat + (Math.random() - 0.5) * 0.005,
      gpsLng: baseLng + (Math.random() - 0.5) * 0.005,
      altitude: 80 + Math.random() * 70,
      order: existingCount + i + 1,
    }))

    updateProject(activeProjectId, {
      photos: [...(currentProject?.photos ?? []), ...newPhotos],
      status: 'uploading'
    })
  }

  const handleTogglePhoto = (idx: number) => {
    if (!activeProject) return
    const photos = [...activeProject.photos]
    photos[idx] = { ...photos[idx], included: !photos[idx].included }
    updateProject(activeProject.id, { photos })
  }

  const handleMovePhoto = (idx: number, direction: 'up' | 'down') => {
    if (!activeProject) return
    const photos = [...activeProject.photos]
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    if (swapIdx < 0 || swapIdx >= photos.length) return
    const temp = photos[idx]
    photos[idx] = photos[swapIdx]
    photos[swapIdx] = temp
    photos.forEach((p, i) => { p.order = i + 1 })
    updateProject(activeProject.id, { photos })
  }

  const handleRemovePhoto = (idx: number) => {
    if (!activeProject) return
    const photos = activeProject.photos.filter((_, i) => i !== idx)
    photos.forEach((p, i) => { p.order = i + 1 })
    updateProject(activeProject.id, { photos })
  }

  const handleAnalyze = async () => {
    if (!activeProject || activeProject.photos.length === 0) return
    setAnalyzing(true)
    setAgentError(null)
    setActiveAgentId(PHOTO_ANALYSIS_AGENT_ID)
    updateProject(activeProject.id, { status: 'analyzing' })

    const includedPhotos = activeProject.photos.filter(p => p.included)
    const photoDescriptions = includedPhotos.map((p, i) =>
      `Photo ${i + 1}: ${p.name}, GPS: (${p.gpsLat.toFixed(4)}, ${p.gpsLng.toFixed(4)}), Altitude: ${p.altitude.toFixed(1)}m`
    ).join('\n')

    const message = `Analyze the following ${includedPhotos.length} drone photos for panorama/orthomosaic stitching:\n\n${photoDescriptions}\n\nPlease analyze overlap patterns, recommend optimal alignment sequence, identify any quality issues, and provide overall stitching recommendations.`

    try {
      const result = await callAIAgent(message, PHOTO_ANALYSIS_AGENT_ID)
      if (result.success) {
        let parsed = result?.response?.result
        if (typeof parsed === 'string') {
          parsed = parseLLMJson(parsed)
        }
        updateProject(activeProject.id, {
          analysisResult: parsed,
          status: 'analyzed'
        })
      } else {
        setAgentError(result?.error ?? 'Analysis failed. Please try again.')
        updateProject(activeProject.id, { status: 'failed' })
      }
    } catch (err: any) {
      setAgentError(err?.message ?? 'An unexpected error occurred.')
      updateProject(activeProject.id, { status: 'failed' })
    } finally {
      setAnalyzing(false)
      setActiveAgentId(null)
    }
  }

  const handleStitch = async () => {
    if (!activeProject) return
    setStitching(true)
    setStitchProgress(0)
    setAgentError(null)
    updateProject(activeProject.id, { status: 'stitching' })

    // Simulate stitching progress
    const interval = setInterval(() => {
      setStitchProgress(prev => {
        if (prev >= 95) {
          clearInterval(interval)
          return 95
        }
        return prev + Math.random() * 8 + 2
      })
    }, 200)

    await new Promise(resolve => setTimeout(resolve, 3500))
    clearInterval(interval)
    setStitchProgress(100)
    setStitching(false)

    // Auto-evaluate with stitch quality agent
    setEvaluating(true)
    setActiveAgentId(STITCH_QUALITY_AGENT_ID)
    updateProject(activeProject.id, { status: 'evaluating' })

    const analysis = activeProject.analysisResult
    const avgOverlap = analysis?.overall_analysis?.avg_overlap ?? 70
    const alignmentConfidence = analysis?.overall_analysis?.alignment_confidence ?? 0.85
    const includedCount = activeProject.photos.filter(p => p.included).length

    const message = `Evaluate the quality of a stitched panoramic image created from ${includedCount} drone photos with the following parameters:
- Resolution: ${activeProject.settings.resolution}%
- Blend mode: ${activeProject.settings.blendMode}
- Output format: ${activeProject.settings.outputFormat}
- Source photos average overlap: ${avgOverlap}%
- Alignment confidence: ${alignmentConfidence}

Please provide a comprehensive quality assessment including scores for each quality category, identify any artifacts, and provide recommendations for improvement.`

    try {
      const result = await callAIAgent(message, STITCH_QUALITY_AGENT_ID)
      if (result.success) {
        let parsed = result?.response?.result
        if (typeof parsed === 'string') {
          parsed = parseLLMJson(parsed)
        }
        const qScore = typeof parsed?.quality_score === 'number' ? parsed.quality_score : null
        updateProject(activeProject.id, {
          stitchQualityResult: parsed,
          status: 'complete',
          qualityScore: qScore
        })
        setScreen('results')
      } else {
        setAgentError(result?.error ?? 'Quality evaluation failed.')
        updateProject(activeProject.id, { status: 'failed' })
      }
    } catch (err: any) {
      setAgentError(err?.message ?? 'An unexpected error occurred.')
      updateProject(activeProject.id, { status: 'failed' })
    } finally {
      setEvaluating(false)
      setActiveAgentId(null)
    }
  }

  const handleProjectNameChange = (name: string) => {
    if (!activeProjectId) return
    updateProject(activeProjectId, { name })
  }

  const handleSettingsChange = (key: keyof ProjectSettings, value: any) => {
    if (!activeProject) return
    updateProject(activeProject.id, {
      settings: { ...activeProject.settings, [key]: value }
    })
  }

  const handleExport = () => {
    if (!activeProject) return
    setExportFilename(activeProject.name.replace(/\s+/g, '_').toLowerCase())
    setExportFormat(activeProject.settings.outputFormat)
    setExportResolution([activeProject.settings.resolution])
    setExportOpen(true)
  }

  const handleDownload = () => {
    // Simulated download
    setExportOpen(false)
  }

  const handleLoadSampleUpload = () => {
    if (!activeProjectId) return
    const samplePhotos = generateSamplePhotos()
    const sampleAnalysis = generateSampleAnalysis()
    updateProject(activeProjectId, {
      photos: samplePhotos,
      analysisResult: sampleAnalysis,
      status: 'analyzed',
      name: 'Sample Aerial Survey'
    })
  }

  // --- Filtered & sorted projects ---
  const filteredProjects = projects.filter(p => {
    if (!searchQuery) return true
    return p.name.toLowerCase().includes(searchQuery.toLowerCase())
  }).sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name)
    if (sortBy === 'status') return a.status.localeCompare(b.status)
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })

  // --- Render ---
  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* LEFT SIDEBAR */}
        <aside className="w-60 flex-shrink-0 border-r border-border bg-card flex flex-col h-screen sticky top-0">
          {/* Branding */}
          <div className="p-3 border-b border-border flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-sm flex items-center justify-center">
              <RiFlightTakeoffLine className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight">DroneStitch Pro</h1>
              <p className="text-[10px] text-muted-foreground leading-tight">Aerial Image Stitching</p>
            </div>
          </div>

          {/* Sample Data Toggle */}
          <div className="px-3 py-2 border-b border-border flex items-center justify-between">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
            <Switch id="sample-toggle" checked={sampleDataOn} onCheckedChange={setSampleDataOn} />
          </div>

          {/* Navigation */}
          <nav className="p-2 space-y-0.5">
            <button onClick={() => setScreen('dashboard')} className={cn('w-full flex items-center gap-2 px-2 py-1.5 rounded-sm text-xs font-medium transition-colors', screen === 'dashboard' ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted')}>
              <RiDashboardLine className="w-4 h-4" />
              Dashboard
            </button>
            <button onClick={handleNewProject} className={cn('w-full flex items-center gap-2 px-2 py-1.5 rounded-sm text-xs font-medium transition-colors', screen === 'upload' && !activeProject?.analysisResult ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted')}>
              <RiAddCircleLine className="w-4 h-4" />
              New Project
            </button>
          </nav>

          <Separator />

          {/* Project List */}
          <div className="px-2 pt-2 pb-1">
            <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider px-1">Projects</span>
          </div>
          <ScrollArea className="flex-1 px-2">
            {projects.length === 0 ? (
              <p className="text-xs text-muted-foreground px-2 py-4 text-center">No projects yet</p>
            ) : (
              <div className="space-y-0.5 pb-2">
                {projects.map(p => (
                  <button key={p.id} onClick={() => handleSelectProject(p)} className={cn('w-full text-left px-2 py-1.5 rounded-sm transition-colors', activeProjectId === p.id ? 'bg-muted' : 'hover:bg-muted/50')}>
                    <div className="flex items-center gap-2">
                      <RiFolder3Line className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium truncate">{p.name}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className="text-[9px] text-muted-foreground">{formatDate(p.createdAt)}</span>
                          <Badge variant="outline" className={cn('text-[8px] px-1 py-0 h-3.5 rounded-sm', statusColor(p.status))}>{p.status}</Badge>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </ScrollArea>

          {/* Agent Status */}
          <div className="p-2 border-t border-border">
            <p className="text-[9px] font-medium text-muted-foreground uppercase tracking-wider mb-1">Agents</p>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <div className={cn('w-1.5 h-1.5 rounded-full', activeAgentId === PHOTO_ANALYSIS_AGENT_ID ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30')} />
                <span className="text-[10px] text-muted-foreground">Photo Analysis</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className={cn('w-1.5 h-1.5 rounded-full', activeAgentId === STITCH_QUALITY_AGENT_ID ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30')} />
                <span className="text-[10px] text-muted-foreground">Stitch Quality</span>
              </div>
            </div>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="flex-1 min-h-screen overflow-y-auto">
          {/* === DASHBOARD SCREEN === */}
          {screen === 'dashboard' && (
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-bold">Dashboard</h2>
                <Button size="sm" onClick={handleNewProject} className="text-xs h-7 gap-1">
                  <RiAddCircleLine className="w-3.5 h-3.5" />
                  New Project
                </Button>
              </div>

              {/* Search & Sort */}
              {projects.length > 0 && (
                <div className="flex items-center gap-2 mb-3">
                  <div className="relative flex-1 max-w-xs">
                    <RiSearchLine className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <Input placeholder="Search projects..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="h-7 text-xs pl-7" />
                  </div>
                  <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
                    <SelectTrigger className="w-32 h-7 text-xs">
                      <RiSortAsc className="w-3 h-3 mr-1" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="date">By Date</SelectItem>
                      <SelectItem value="name">By Name</SelectItem>
                      <SelectItem value="status">By Status</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Empty State */}
              {filteredProjects.length === 0 && (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="w-16 h-16 bg-muted rounded-sm flex items-center justify-center mb-3">
                    <RiImageLine className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-sm font-semibold mb-1">No projects yet</h3>
                  <p className="text-xs text-muted-foreground mb-4 max-w-xs">Upload drone photos to create panoramic and orthomosaic imagery with AI-powered alignment and quality analysis.</p>
                  <Button size="sm" onClick={handleNewProject} className="text-xs h-7 gap-1">
                    <RiAddCircleLine className="w-3.5 h-3.5" />
                    Start New Project
                  </Button>
                </div>
              )}

              {/* Project Grid */}
              {filteredProjects.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredProjects.map(project => (
                    <Card key={project.id} className="cursor-pointer hover:border-primary/50 transition-colors border" onClick={() => handleSelectProject(project)}>
                      <CardContent className="p-3">
                        <div className="flex items-start justify-between mb-2">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-semibold truncate">{project.name}</h3>
                            <p className="text-[10px] text-muted-foreground">{formatDate(project.createdAt)}</p>
                          </div>
                          <Badge variant="outline" className={cn('text-[9px] px-1.5 py-0 h-4 rounded-sm flex-shrink-0 ml-2', statusColor(project.status))}>{project.status}</Badge>
                        </div>
                        <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                          <span className="flex items-center gap-0.5">
                            <RiImageLine className="w-3 h-3" />
                            {project.photos.length} photos
                          </span>
                          <span className="flex items-center gap-0.5">
                            <RiSettings3Line className="w-3 h-3" />
                            {project.settings.blendMode}
                          </span>
                          {project.qualityScore !== null && (
                            <span className="flex items-center gap-0.5">
                              <RiStarLine className="w-3 h-3" />
                              {project.qualityScore}/100
                            </span>
                          )}
                        </div>
                        {/* Quality bar if complete */}
                        {project.qualityScore !== null && (
                          <div className="mt-2">
                            <div className="h-1.5 bg-muted rounded-sm overflow-hidden">
                              <div className={cn('h-full rounded-sm', project.qualityScore >= 80 ? 'bg-accent' : project.qualityScore >= 60 ? 'bg-orange-500' : 'bg-destructive')} style={{ width: `${project.qualityScore}%` }} />
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* === UPLOAD & ANALYSIS SCREEN === */}
          {screen === 'upload' && activeProject && (
            <div className="p-4">
              {/* Header */}
              <div className="flex items-center gap-2 mb-3">
                <Button variant="ghost" size="sm" onClick={() => setScreen('dashboard')} className="h-7 w-7 p-0">
                  <RiArrowLeftLine className="w-4 h-4" />
                </Button>
                <Input value={activeProject.name} onChange={(e) => handleProjectNameChange(e.target.value)} className="h-7 text-sm font-semibold max-w-xs border-transparent hover:border-border focus:border-border" />
                <Badge variant="outline" className={cn('text-[9px] px-1.5 h-4 rounded-sm', statusColor(activeProject.status))}>{activeProject.status}</Badge>
              </div>

              {agentError && (
                <div className="mb-3 p-2 bg-destructive/10 border border-destructive/30 rounded-sm flex items-start gap-2">
                  <RiErrorWarningLine className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium text-destructive">Error</p>
                    <p className="text-[10px] text-destructive/80">{agentError}</p>
                  </div>
                  <Button variant="ghost" size="sm" className="ml-auto h-5 w-5 p-0" onClick={() => setAgentError(null)}>
                    <RiCloseLine className="w-3 h-3" />
                  </Button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {/* LEFT COLUMN: Upload & Photos */}
                <div className="space-y-3">
                  {/* Upload Zone */}
                  <Card className="border">
                    <CardHeader className="p-3 pb-1">
                      <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                        <RiUploadCloud2Line className="w-4 h-4" />
                        Upload Photos
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-3 pt-1">
                      <div onDragOver={(e) => { e.preventDefault(); setDragOver(true) }} onDragLeave={() => setDragOver(false)} onDrop={handleFileDrop} onClick={() => fileInputRef.current?.click()} className={cn('border-2 border-dashed rounded-sm p-6 text-center cursor-pointer transition-colors', dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50')}>
                        <RiUploadCloud2Line className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                        <p className="text-xs font-medium">Drop drone photos here</p>
                        <p className="text-[10px] text-muted-foreground mt-1">JPG, PNG, TIFF, DNG accepted</p>
                      </div>
                      <input ref={fileInputRef} type="file" className="hidden" multiple accept=".jpg,.jpeg,.png,.tiff,.tif,.dng" onChange={handleFileSelect} />

                      {sampleDataOn && activeProject.photos.length === 0 && (
                        <Button variant="outline" size="sm" className="mt-2 w-full text-xs h-7" onClick={handleLoadSampleUpload}>
                          Load Sample Photos
                        </Button>
                      )}
                    </CardContent>
                  </Card>

                  {/* Photo Thumbnails */}
                  {activeProject.photos.length > 0 && (
                    <Card className="border">
                      <CardHeader className="p-3 pb-1">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-xs font-semibold">{activeProject.photos.length} Photos</CardTitle>
                          <span className="text-[10px] text-muted-foreground">{activeProject.photos.filter(p => p.included).length} included</span>
                        </div>
                      </CardHeader>
                      <CardContent className="p-3 pt-1">
                        <ScrollArea className="max-h-72">
                          <div className="space-y-1">
                            {activeProject.photos.map((photo, idx) => (
                              <div key={idx} className={cn('flex items-center gap-2 p-1.5 rounded-sm border text-xs', photo.included ? 'border-border bg-card' : 'border-border/50 bg-muted/50 opacity-60')}>
                                <span className="text-[10px] text-muted-foreground w-4 text-center font-mono">{photo.order}</span>
                                {photo.preview ? (
                                  <div className="w-8 h-8 rounded-sm overflow-hidden bg-muted flex-shrink-0">
                                    <img src={photo.preview} alt={photo.name} className="w-full h-full object-cover" />
                                  </div>
                                ) : (
                                  <div className="w-8 h-8 rounded-sm bg-muted flex items-center justify-center flex-shrink-0">
                                    <RiImageLine className="w-4 h-4 text-muted-foreground" />
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="text-[10px] font-medium truncate">{photo.name}</p>
                                  <p className="text-[9px] text-muted-foreground">
                                    {photo.gpsLat.toFixed(4)}, {photo.gpsLng.toFixed(4)} | {photo.altitude.toFixed(0)}m
                                  </p>
                                </div>
                                <Badge variant="outline" className="text-[8px] px-1 py-0 h-3.5 rounded-sm">{photo.altitude.toFixed(0)}m</Badge>
                                <div className="flex items-center gap-0.5">
                                  <button onClick={() => handleMovePhoto(idx, 'up')} className="p-0.5 hover:bg-muted rounded-sm" disabled={idx === 0}>
                                    <RiArrowUpLine className="w-3 h-3" />
                                  </button>
                                  <button onClick={() => handleMovePhoto(idx, 'down')} className="p-0.5 hover:bg-muted rounded-sm" disabled={idx === activeProject.photos.length - 1}>
                                    <RiArrowDownLine className="w-3 h-3" />
                                  </button>
                                  <button onClick={() => handleTogglePhoto(idx)} className={cn('p-0.5 rounded-sm', photo.included ? 'text-accent hover:bg-muted' : 'text-muted-foreground hover:bg-muted')}>
                                    {photo.included ? <RiCheckboxCircleLine className="w-3 h-3" /> : <RiCloseLine className="w-3 h-3" />}
                                  </button>
                                  <button onClick={() => handleRemovePhoto(idx)} className="p-0.5 hover:bg-muted rounded-sm text-destructive/70 hover:text-destructive">
                                    <RiDeleteBinLine className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </CardContent>
                    </Card>
                  )}

                  {/* Analyze Button */}
                  {activeProject.photos.length > 0 && (
                    <Button onClick={handleAnalyze} disabled={analyzing || activeProject.photos.filter(p => p.included).length === 0} className="w-full h-8 text-xs gap-1.5">
                      {analyzing ? (
                        <>
                          <RiLoader4Line className="w-3.5 h-3.5 animate-spin" />
                          Analyzing {activeProject.photos.filter(p => p.included).length} photos...
                        </>
                      ) : (
                        <>
                          <RiSearchLine className="w-3.5 h-3.5" />
                          Analyze &amp; Align ({activeProject.photos.filter(p => p.included).length} photos)
                        </>
                      )}
                    </Button>
                  )}

                  {/* Manual Adjustment Controls */}
                  {activeProject.analysisResult && (
                    <Card className="border">
                      <CardHeader className="p-3 pb-1">
                        <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                          <RiSettings3Line className="w-4 h-4" />
                          Stitch Settings
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-3 pt-2 space-y-3">
                        {/* Resolution Slider */}
                        <div>
                          <div className="flex justify-between text-[10px] mb-1">
                            <span className="text-muted-foreground">Resolution</span>
                            <span className="font-medium">{activeProject.settings.resolution}%</span>
                          </div>
                          <Slider value={[activeProject.settings.resolution]} onValueChange={(v) => handleSettingsChange('resolution', v[0])} min={25} max={100} step={5} className="w-full" />
                        </div>

                        {/* Blend Mode */}
                        <div>
                          <Label className="text-[10px] text-muted-foreground">Blend Mode</Label>
                          <Select value={activeProject.settings.blendMode} onValueChange={(v) => handleSettingsChange('blendMode', v)}>
                            <SelectTrigger className="h-7 text-xs mt-0.5">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="linear">Linear</SelectItem>
                              <SelectItem value="multiband">Multiband</SelectItem>
                              <SelectItem value="feather">Feather</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Output Format */}
                        <div>
                          <Label className="text-[10px] text-muted-foreground">Output Format</Label>
                          <div className="flex gap-1 mt-1">
                            {['TIFF', 'JPEG', 'PNG'].map(fmt => (
                              <Button key={fmt} variant={activeProject.settings.outputFormat === fmt ? 'default' : 'outline'} size="sm" className="h-6 text-[10px] px-3 flex-1" onClick={() => handleSettingsChange('outputFormat', fmt)}>
                                {fmt}
                              </Button>
                            ))}
                          </div>
                        </div>

                        {/* Stitch Button */}
                        <Button onClick={handleStitch} disabled={stitching || evaluating} className="w-full h-8 text-xs gap-1.5">
                          {stitching ? (
                            <>
                              <RiLoader4Line className="w-3.5 h-3.5 animate-spin" />
                              Stitching...
                            </>
                          ) : evaluating ? (
                            <>
                              <RiLoader4Line className="w-3.5 h-3.5 animate-spin" />
                              Evaluating Quality...
                            </>
                          ) : (
                            <>
                              <RiImageLine className="w-3.5 h-3.5" />
                              Stitch Image
                            </>
                          )}
                        </Button>

                        {/* Progress Bar */}
                        {(stitching || evaluating) && (
                          <div className="space-y-1">
                            <Progress value={stitching ? stitchProgress : 100} className="h-1.5" />
                            <p className="text-[10px] text-muted-foreground text-center">
                              {stitching ? `Stitching: ${Math.floor(stitchProgress)}%` : 'Running quality evaluation...'}
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </div>

                {/* RIGHT COLUMN: Analysis Results */}
                <div className="space-y-3">
                  {/* Loading Skeleton */}
                  {analyzing && (
                    <Card className="border">
                      <CardContent className="p-3 space-y-3">
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-32 w-full" />
                      </CardContent>
                    </Card>
                  )}

                  {/* Analysis Results */}
                  {!analyzing && activeProject.analysisResult && (() => {
                    const ar: PhotoAnalysisResponse = activeProject.analysisResult
                    const oa = ar?.overall_analysis
                    const alignSeq = Array.isArray(ar?.alignment_sequence) ? ar.alignment_sequence : []
                    const flagged = Array.isArray(ar?.flagged_issues) ? ar.flagged_issues : []

                    return (
                      <>
                        {/* Summary Card */}
                        <Card className="border">
                          <CardHeader className="p-3 pb-1">
                            <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                              <RiCheckLine className="w-4 h-4 text-accent" />
                              Analysis Summary
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="p-3 pt-1">
                            <div className="grid grid-cols-3 gap-2 mb-2">
                              <div className="bg-muted rounded-sm p-2 text-center">
                                <p className="text-lg font-bold">{oa?.total_photos ?? '-'}</p>
                                <p className="text-[9px] text-muted-foreground">Photos</p>
                              </div>
                              <div className="bg-muted rounded-sm p-2 text-center">
                                <p className="text-lg font-bold">{typeof oa?.avg_overlap === 'number' ? `${oa.avg_overlap.toFixed(1)}%` : '-'}</p>
                                <p className="text-[9px] text-muted-foreground">Avg Overlap</p>
                              </div>
                              <div className="bg-muted rounded-sm p-2 text-center">
                                <p className="text-lg font-bold">{typeof oa?.alignment_confidence === 'number' ? `${(oa.alignment_confidence * 100).toFixed(0)}%` : '-'}</p>
                                <p className="text-[9px] text-muted-foreground">Confidence</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 mb-2 text-[10px]">
                              <Badge variant="outline" className="text-[9px] rounded-sm">{oa?.coverage_quality ?? 'N/A'}</Badge>
                              <span className="text-muted-foreground">Blend: {oa?.recommended_blend_mode ?? '-'}</span>
                              <span className="text-muted-foreground">Res: {oa?.estimated_output_resolution ?? '-'}</span>
                            </div>
                            {oa?.summary && (
                              <div className="text-xs text-muted-foreground border-t border-border pt-2 mt-2">
                                {renderMarkdown(oa.summary)}
                              </div>
                            )}
                          </CardContent>
                        </Card>

                        {/* Tabs for Alignment, Issues, GPS */}
                        <Card className="border">
                          <CardContent className="p-0">
                            <Tabs defaultValue="alignment" className="w-full">
                              <TabsList className="w-full justify-start rounded-none border-b border-border bg-transparent h-8 px-2">
                                <TabsTrigger value="alignment" className="text-[10px] h-6 px-2 data-[state=active]:bg-muted rounded-sm">Alignment ({alignSeq.length})</TabsTrigger>
                                <TabsTrigger value="issues" className="text-[10px] h-6 px-2 data-[state=active]:bg-muted rounded-sm">Issues ({flagged.length})</TabsTrigger>
                                <TabsTrigger value="gps" className="text-[10px] h-6 px-2 data-[state=active]:bg-muted rounded-sm">GPS Map</TabsTrigger>
                              </TabsList>

                              {/* Alignment Table */}
                              <TabsContent value="alignment" className="mt-0 p-2">
                                <ScrollArea className="max-h-64">
                                  <Table>
                                    <TableHeader>
                                      <TableRow className="hover:bg-transparent">
                                        <TableHead className="text-[9px] h-6 px-1 w-8">#</TableHead>
                                        <TableHead className="text-[9px] h-6 px-1">File</TableHead>
                                        <TableHead className="text-[9px] h-6 px-1">GPS</TableHead>
                                        <TableHead className="text-[9px] h-6 px-1 w-12">Alt</TableHead>
                                        <TableHead className="text-[9px] h-6 px-1 w-12">Angle</TableHead>
                                        <TableHead className="text-[9px] h-6 px-1 w-14">Overlap</TableHead>
                                        <TableHead className="text-[9px] h-6 px-1 w-12">Score</TableHead>
                                        <TableHead className="text-[9px] h-6 px-1 w-14">Status</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {alignSeq.map((item, i) => (
                                        <TableRow key={i} className="hover:bg-muted/50">
                                          <TableCell className="text-[10px] p-1 font-mono">{item.order ?? i + 1}</TableCell>
                                          <TableCell className="text-[10px] p-1 font-medium">{item.filename ?? '-'}</TableCell>
                                          <TableCell className="text-[9px] p-1 text-muted-foreground font-mono">
                                            {typeof item.gps_lat === 'number' ? item.gps_lat.toFixed(4) : '-'}, {typeof item.gps_lng === 'number' ? item.gps_lng.toFixed(4) : '-'}
                                          </TableCell>
                                          <TableCell className="text-[10px] p-1">{typeof item.altitude_m === 'number' ? `${item.altitude_m}m` : '-'}</TableCell>
                                          <TableCell className="text-[10px] p-1">{item.camera_angle ?? '-'}</TableCell>
                                          <TableCell className="text-[10px] p-1">{typeof item.overlap_percent === 'number' ? `${item.overlap_percent}%` : '-'}</TableCell>
                                          <TableCell className="text-[10px] p-1 font-medium">{item.quality_score ?? '-'}</TableCell>
                                          <TableCell className="p-1">
                                            <span className={cn('text-[9px] font-medium', qualityStatusColor(item.quality_status ?? ''))}>
                                              {item.quality_status ?? '-'}
                                            </span>
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </ScrollArea>
                              </TabsContent>

                              {/* Flagged Issues */}
                              <TabsContent value="issues" className="mt-0 p-2">
                                <ScrollArea className="max-h-64">
                                  {flagged.length === 0 ? (
                                    <div className="text-center py-6">
                                      <RiCheckboxCircleLine className="w-6 h-6 text-accent mx-auto mb-1" />
                                      <p className="text-xs text-muted-foreground">No issues detected</p>
                                    </div>
                                  ) : (
                                    <div className="space-y-2">
                                      {flagged.map((issue, i) => (
                                        <div key={i} className="border border-border rounded-sm p-2">
                                          <div className="flex items-center gap-1.5 mb-1">
                                            <Badge className={cn('text-[8px] px-1 py-0 h-3.5 rounded-sm', severityColor(issue.severity ?? ''))}>{issue.severity ?? 'unknown'}</Badge>
                                            <span className="text-[10px] font-medium">{issue.filename ?? '-'}</span>
                                            <span className="text-[9px] text-muted-foreground ml-auto">{issue.issue_type ?? '-'}</span>
                                          </div>
                                          <p className="text-[10px] text-muted-foreground mb-1">{issue.description ?? ''}</p>
                                          {issue.recommendation && (
                                            <div className="flex items-start gap-1 bg-muted rounded-sm p-1.5">
                                              <RiInformationLine className="w-3 h-3 text-primary mt-0.5 flex-shrink-0" />
                                              <p className="text-[9px] text-muted-foreground">{issue.recommendation}</p>
                                            </div>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </ScrollArea>
                              </TabsContent>

                              {/* GPS Map */}
                              <TabsContent value="gps" className="mt-0 p-2">
                                <GPSMiniMap photos={alignSeq} />
                              </TabsContent>
                            </Tabs>
                          </CardContent>
                        </Card>
                      </>
                    )
                  })()}

                  {/* Empty analysis state */}
                  {!analyzing && !activeProject.analysisResult && activeProject.photos.length > 0 && (
                    <Card className="border">
                      <CardContent className="p-6 text-center">
                        <RiSearchLine className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                        <p className="text-xs font-medium mb-1">Ready for Analysis</p>
                        <p className="text-[10px] text-muted-foreground">Click "Analyze & Align" to process your uploaded photos and detect alignment patterns.</p>
                      </CardContent>
                    </Card>
                  )}

                  {/* No photos state */}
                  {!analyzing && activeProject.photos.length === 0 && (
                    <Card className="border">
                      <CardContent className="p-6 text-center">
                        <RiUploadCloud2Line className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                        <p className="text-xs font-medium mb-1">Upload Photos First</p>
                        <p className="text-[10px] text-muted-foreground">Drop drone photos in the upload area to get started with analysis.</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* === STITCH RESULTS SCREEN === */}
          {screen === 'results' && activeProject && (
            <div className="p-4">
              {/* Header */}
              <div className="flex items-center gap-2 mb-3">
                <Button variant="ghost" size="sm" onClick={() => setScreen('upload')} className="h-7 w-7 p-0">
                  <RiArrowLeftLine className="w-4 h-4" />
                </Button>
                <h2 className="text-sm font-bold">{activeProject.name}</h2>
                <Badge variant="outline" className={cn('text-[9px] px-1.5 h-4 rounded-sm', statusColor(activeProject.status))}>{activeProject.status}</Badge>
                <div className="ml-auto flex gap-1.5">
                  <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => setScreen('upload')}>
                    <RiRefreshLine className="w-3 h-3" />
                    Re-adjust
                  </Button>
                  <Button size="sm" className="h-7 text-xs gap-1" onClick={handleExport}>
                    <RiDownloadLine className="w-3 h-3" />
                    Export
                  </Button>
                </div>
              </div>

              {agentError && (
                <div className="mb-3 p-2 bg-destructive/10 border border-destructive/30 rounded-sm flex items-start gap-2">
                  <RiErrorWarningLine className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-destructive">{agentError}</p>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
                {/* Stitched Image Preview */}
                <div className="lg:col-span-3 space-y-3">
                  <Card className="border">
                    <CardHeader className="p-3 pb-1">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-xs font-semibold">Stitched Output</CardTitle>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                            <RiZoomInLine className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                            <RiZoomOutLine className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-3 pt-1">
                      <div className="w-full aspect-video bg-gradient-to-br from-blue-900/20 via-green-900/20 to-amber-900/20 rounded-sm border border-border flex flex-col items-center justify-center relative overflow-hidden">
                        <div className="absolute inset-0 opacity-10">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="absolute border border-primary/20" style={{ left: `${10 + i * 15}%`, top: `${5 + (i % 3) * 20}%`, width: '30%', height: '40%' }} />
                          ))}
                        </div>
                        <RiImageLine className="w-10 h-10 text-muted-foreground mb-2" />
                        <p className="text-xs font-medium text-muted-foreground">Stitched Panorama</p>
                        <p className="text-[10px] text-muted-foreground">{activeProject.name}</p>
                        <div className="mt-2 flex gap-2 text-[9px] text-muted-foreground">
                          <span>{activeProject.photos.filter(p => p.included).length} photos</span>
                          <span>{activeProject.settings.resolution}% res</span>
                          <span>{activeProject.settings.blendMode}</span>
                          <span>{activeProject.settings.outputFormat}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Artifacts Table */}
                  {activeProject.stitchQualityResult && (() => {
                    const sqr: StitchQualityResponse = activeProject.stitchQualityResult
                    const artifacts = Array.isArray(sqr?.artifacts) ? sqr.artifacts : []
                    const recommendations = Array.isArray(sqr?.recommendations) ? sqr.recommendations : []

                    return (
                      <Tabs defaultValue="artifacts" className="w-full">
                        <TabsList className="w-full justify-start bg-transparent h-8 px-0 gap-1">
                          <TabsTrigger value="artifacts" className="text-[10px] h-6 px-2 border border-border data-[state=active]:bg-card rounded-sm">Artifacts ({artifacts.length})</TabsTrigger>
                          <TabsTrigger value="recommendations" className="text-[10px] h-6 px-2 border border-border data-[state=active]:bg-card rounded-sm">Recommendations ({recommendations.length})</TabsTrigger>
                        </TabsList>

                        <TabsContent value="artifacts" className="mt-2">
                          <Card className="border">
                            <CardContent className="p-0">
                              {artifacts.length === 0 ? (
                                <div className="p-4 text-center">
                                  <RiCheckboxCircleLine className="w-5 h-5 text-accent mx-auto mb-1" />
                                  <p className="text-xs text-muted-foreground">No artifacts detected</p>
                                </div>
                              ) : (
                                <Table>
                                  <TableHeader>
                                    <TableRow className="hover:bg-transparent">
                                      <TableHead className="text-[9px] h-6 px-2">Type</TableHead>
                                      <TableHead className="text-[9px] h-6 px-2">Location</TableHead>
                                      <TableHead className="text-[9px] h-6 px-2 w-16">Severity</TableHead>
                                      <TableHead className="text-[9px] h-6 px-2">Description</TableHead>
                                      <TableHead className="text-[9px] h-6 px-2">Fix Suggestion</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {artifacts.map((a, i) => (
                                      <TableRow key={i} className="hover:bg-muted/50">
                                        <TableCell className="text-[10px] p-2 font-medium">{a.type ?? '-'}</TableCell>
                                        <TableCell className="text-[10px] p-2 text-muted-foreground">{a.location ?? '-'}</TableCell>
                                        <TableCell className="p-2">
                                          <Badge className={cn('text-[8px] px-1 py-0 h-3.5 rounded-sm', severityColor(a.severity ?? ''))}>{a.severity ?? '-'}</Badge>
                                        </TableCell>
                                        <TableCell className="text-[10px] p-2 text-muted-foreground max-w-48">{a.description ?? '-'}</TableCell>
                                        <TableCell className="text-[10px] p-2 text-muted-foreground max-w-48">{a.fix_suggestion ?? '-'}</TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              )}
                            </CardContent>
                          </Card>
                        </TabsContent>

                        <TabsContent value="recommendations" className="mt-2">
                          <Card className="border">
                            <CardContent className="p-2">
                              {recommendations.length === 0 ? (
                                <p className="text-xs text-muted-foreground text-center py-4">No recommendations</p>
                              ) : (
                                <div className="space-y-2">
                                  {recommendations.map((r, i) => (
                                    <div key={i} className="border border-border rounded-sm p-2">
                                      <div className="flex items-center gap-1.5 mb-1">
                                        <Badge className={cn('text-[8px] px-1 py-0 h-3.5 rounded-sm', severityColor(r.priority ?? ''))}>{r.priority ?? '-'}</Badge>
                                        <span className="text-[10px] font-medium">{r.category ?? '-'}</span>
                                      </div>
                                      <p className="text-[10px] text-foreground mb-1">{r.action ?? '-'}</p>
                                      {r.expected_improvement && (
                                        <p className="text-[9px] text-muted-foreground flex items-center gap-1">
                                          <RiArrowUpLine className="w-2.5 h-2.5 text-accent" />
                                          {r.expected_improvement}
                                        </p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        </TabsContent>
                      </Tabs>
                    )
                  })()}
                </div>

                {/* Quality Panel */}
                <div className="lg:col-span-2 space-y-3">
                  {activeProject.stitchQualityResult ? (() => {
                    const sqr: StitchQualityResponse = activeProject.stitchQualityResult
                    const cs = sqr?.category_scores

                    return (
                      <>
                        {/* Overall Score */}
                        <Card className="border">
                          <CardHeader className="p-3 pb-1">
                            <CardTitle className="text-xs font-semibold">Quality Score</CardTitle>
                          </CardHeader>
                          <CardContent className="p-3 pt-1">
                            <div className="flex items-center justify-center gap-4">
                              <div className="relative">
                                <ScoreGauge score={sqr?.quality_score ?? 0} size={100} />
                              </div>
                              <div className="text-center">
                                <span className={cn('text-2xl font-bold', gradeColor(sqr?.grade ?? ''))}>{sqr?.grade ?? '-'}</span>
                                <p className="text-[10px] text-muted-foreground">Grade</p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Category Scores */}
                        <Card className="border">
                          <CardHeader className="p-3 pb-1">
                            <CardTitle className="text-xs font-semibold">Category Scores</CardTitle>
                          </CardHeader>
                          <CardContent className="p-3 pt-2 space-y-2">
                            <CategoryBar label="Seam Quality" value={cs?.seam_quality ?? 0} />
                            <CategoryBar label="Color Consistency" value={cs?.color_consistency ?? 0} />
                            <CategoryBar label="Resolution Preservation" value={cs?.resolution_preservation ?? 0} />
                            <CategoryBar label="Alignment Accuracy" value={cs?.alignment_accuracy ?? 0} />
                            <CategoryBar label="Overall Blending" value={cs?.overall_blending ?? 0} />
                          </CardContent>
                        </Card>

                        {/* Summary */}
                        {sqr?.summary && (
                          <Card className="border">
                            <CardHeader className="p-3 pb-1">
                              <CardTitle className="text-xs font-semibold">Summary</CardTitle>
                            </CardHeader>
                            <CardContent className="p-3 pt-1">
                              {renderMarkdown(sqr.summary)}
                            </CardContent>
                          </Card>
                        )}
                      </>
                    )
                  })() : (
                    <Card className="border">
                      <CardContent className="p-6 text-center">
                        <Skeleton className="h-20 w-20 rounded-full mx-auto mb-3" />
                        <Skeleton className="h-4 w-32 mx-auto mb-2" />
                        <Skeleton className="h-3 w-48 mx-auto" />
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Fallback: if no active project on upload/results screen */}
          {(screen === 'upload' || screen === 'results') && !activeProject && (
            <div className="flex flex-col items-center justify-center h-[70vh] text-center">
              <RiFolder3Line className="w-10 h-10 text-muted-foreground mb-2" />
              <p className="text-sm font-medium mb-1">No project selected</p>
              <p className="text-xs text-muted-foreground mb-3">Select a project from the sidebar or create a new one.</p>
              <Button size="sm" onClick={handleNewProject} className="text-xs h-7 gap-1">
                <RiAddCircleLine className="w-3.5 h-3.5" />
                New Project
              </Button>
            </div>
          )}
        </main>

        {/* EXPORT DIALOG */}
        <Dialog open={exportOpen} onOpenChange={setExportOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-sm">Export Stitched Image</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">Configure export settings and download.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              {/* Format */}
              <div>
                <Label className="text-xs text-muted-foreground">Format</Label>
                <div className="flex gap-1 mt-1">
                  {['TIFF', 'JPEG', 'PNG'].map(fmt => (
                    <Button key={fmt} variant={exportFormat === fmt ? 'default' : 'outline'} size="sm" className="h-7 text-xs px-4 flex-1" onClick={() => setExportFormat(fmt)}>
                      {fmt}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Resolution */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <Label className="text-muted-foreground">Resolution</Label>
                  <span className="font-medium">{exportResolution[0]}%</span>
                </div>
                <Slider value={exportResolution} onValueChange={setExportResolution} min={25} max={100} step={5} />
              </div>

              {/* Filename */}
              <div>
                <Label className="text-xs text-muted-foreground">Filename</Label>
                <Input value={exportFilename} onChange={(e) => setExportFilename(e.target.value)} className="h-7 text-xs mt-0.5" placeholder="output_filename" />
                <p className="text-[9px] text-muted-foreground mt-0.5">{exportFilename || 'output'}.{exportFormat.toLowerCase()}</p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setExportOpen(false)}>Cancel</Button>
              <Button size="sm" className="h-7 text-xs gap-1" onClick={handleDownload}>
                <RiDownloadLine className="w-3 h-3" />
                Download
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ErrorBoundary>
  )
}
