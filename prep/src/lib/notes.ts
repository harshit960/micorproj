import type { VideoLesson } from './history'

export interface VideoNote {
  videoId: string
  source: 'transcript' | 'study'
  summary: string
  points: string[]
  example: string
  question: string
  answer: string
  cue?: number
}

export function noteQueue(lessons: VideoLesson[], ready: Set<string>) {
  const missing = lessons.filter(v => !ready.has(v.videoId))
  const completed = missing.filter(v => v.status !== 'upcoming')
  return {
    pending: completed.length,
    remaining: missing.length,
    videos: completed.length ? completed : missing.slice(0, 2),
  }
}

function validText(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= limit
}

// Only accept a small, plain-text note for a known course video. No arbitrary URLs or HTML.
export function parseVideoNote(input: unknown, lessons: VideoLesson[]): VideoNote | null {
  if (!input || typeof input !== 'object') return null
  const { videoId, source, summary, points, example, question, answer, cue } = input as Record<string, unknown>
  if (typeof videoId !== 'string') return null
  const lesson = lessons.find(v => v.videoId === videoId)
  if (!lesson || (source !== 'transcript' && source !== 'study')) return null
  if (!validText(summary, 900) || !validText(example, 1200) || !validText(question, 400) || !validText(answer, 900)) return null
  if (!Array.isArray(points) || points.length < 2 || points.length > 6 || !points.every(p => validText(p, 600))) return null
  if (cue !== undefined) {
    const length = lesson.duration?.split(':').reduce((seconds, part) => seconds * 60 + Number(part), 0)
    if (source !== 'transcript' || typeof cue !== 'number' || !Number.isInteger(cue) || cue < 0 || cue >= (length ?? 86400)) return null
  }
  return { videoId, source, summary, points, example, question, answer, ...(cue !== undefined && { cue }) }
}
