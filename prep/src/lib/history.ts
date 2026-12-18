import type { Day, Task } from './plan'
import type { DayDoc } from './db'

export type Entry = {
  id: string
  day: number
  at: number | null
  kind: Task['kind'] | 'log'
  title: string
  track?: Task['track']
  channel?: string
  videoId?: string
  watchOnly?: boolean
  difficulty?: string
  minutes?: number
  text?: string
  url?: string
}

// The checked and watched sets remain authoritative, including when work is undone.
// Older records have no per-item timestamps. Never infer one from a scheduled date.
export function history(plan: Day[], docs: ReadonlyMap<number, DayDoc>) {
  const entries: Entry[] = []
  for (const day of plan) {
    const doc = docs.get(day.n)
    if (!doc) continue
    for (const t of day.tasks) {
      const done = doc.done.includes(t.id)
      const seen = t.kind === 'video' && t.videoId && doc.watched?.includes(t.videoId)
      if (!done && !seen) continue
      const date = done ? doc.doneAt?.[t.id] : t.videoId && doc.watchedAt?.[t.videoId]
      entries.push({
        id: t.id, day: day.n, at: date ? date.getTime() : null, title: t.title, kind: t.kind, track: t.track,
        videoId: t.videoId, channel: t.channel, watchOnly: !done, difficulty: t.difficulty, url: t.url,
      })
    }
    const log = doc.log
    if (log && (log.minutes || log.note.trim())) {
      entries.push({
        id: 'log-' + day.n, day: day.n, at: log.updatedAt.getTime(), kind: 'log',
        title: day.title, text: log.note, minutes: log.minutes,
      })
    }
  }
  return entries.sort((a, b) => (b.at ?? 0) - (a.at ?? 0) || b.day - a.day)
}

export type VideoLesson = {
  videoId: string
  day: number
  title: string
  track: Task['track']
  channel?: string
  duration?: string
  videoTitle?: string
  url?: string
  prompt?: string
  status: 'completed' | 'watched' | 'upcoming'
}

export function lessons(plan: Day[], docs: ReadonlyMap<number, DayDoc>): VideoLesson[] {
  return plan.flatMap(day => day.tasks.flatMap(t => {
    if (t.kind !== 'video' || !t.videoId) return []
    const doc = docs.get(day.n)
    const { videoId, title, track, channel, duration, videoTitle, url } = t
    return [{
      videoId, day: day.n, title, track, channel, duration, videoTitle, url, prompt: t.note,
      status: doc?.done.includes(t.id) ? 'completed' : doc?.watched?.includes(videoId) ? 'watched' : 'upcoming',
    }]
  }))
}
