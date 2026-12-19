import type { VideoLesson } from './history'

export interface VideoNote {
  videoId: string
  source: 'transcript' | 'study'
  summary: string
  sections: { heading: string; body: string }[]
  example: string
  questions: { question: string; answer: string }[]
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
  const { videoId, source, summary, sections, example, questions, cue } = input as Record<string, unknown>
  if (typeof videoId !== 'string') return null
  const lesson = lessons.find(v => v.videoId === videoId)
  if (!lesson || (source !== 'transcript' && source !== 'study')) return null
  if (!validText(summary, 1000) || !validText(example, 2400)) return null
  if (!Array.isArray(sections) || sections.length < 4 || sections.length > 8) return null
  if (!sections.every(s => validText(s?.heading, 140) && validText(s?.body, 1800))) return null
  if (!Array.isArray(questions) || questions.length < 2 || questions.length > 5) return null
  if (!questions.every(q => validText(q?.question, 500) && validText(q?.answer, 1200))) return null
  if (cue !== undefined) {
    const length = lesson.duration?.split(':').reduce((seconds, part) => seconds * 60 + Number(part), 0)
    if (source !== 'transcript' || typeof cue !== 'number' || !Number.isInteger(cue) || cue < 0 || cue >= (length ?? 86400)) return null
  }
  return {
    videoId, source, summary, example,
    sections: sections.map(({ heading, body }) => ({ heading, body })),
    questions: questions.map(({ question, answer }) => ({ question, answer })),
    ...(cue !== undefined && { cue }),
  }
}
