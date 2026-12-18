import type { Day, Task } from './plan'
import type { DayDoc } from './db'

export type Concept = Pick<Task, 'id' | 'title' | 'track' | 'channel'> & {
  day: number
  videoId: string
  duration: string
}

function runtime(duration?: string) {
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(duration ?? '')
  return match ? Number(match[1]) * 60 + Number(match[2]) : 0
}

export function isQuickConcept(task: Task): task is Task & { duration: string; videoId: string } {
  const seconds = runtime(task.duration)
  return task.kind === 'video' && task.track !== 'dsa' && !!task.videoId && seconds > 0 && seconds <= 1200
}

// Rotate before filtering so completing a task doesn't reshuffle the rest of the queue.
export function quickConcepts(plan: Day[], days: ReadonlyMap<number, Pick<DayDoc, 'done' | 'watched'>>, today: string) {
  const preferred: Concept[] = []
  const shorter: Concept[] = []
  for (const day of plan) {
    for (const task of day.tasks) {
      if (!isQuickConcept(task)) continue
      const { id, title, channel, duration, videoId, track } = task
      const group = runtime(duration) >= 900 ? preferred : shorter
      group.push({ day: day.n, id, title, channel, duration, videoId, track })
    }
  }
  const date = Date.parse(today) / 86400000
  return [preferred, shorter].flatMap(group => {
    if (!group.length) return []
    const start = date % group.length
    return [...group.slice(start), ...group.slice(0, start)]
  }).filter(item => {
    const doc = days.get(item.day)
    return !doc?.done.includes(item.id) && !doc?.watched?.includes(item.videoId)
  })
}

export function hasWatched(task: Task, watched?: string[]) {
  return !!task.videoId && !!watched?.includes(task.videoId)
}

export function remainingMinutes(task: Task, watched: boolean) {
  if (!watched) return task.mins
  return Math.max(0, task.mins - Math.ceil(runtime(task.duration) / 60))
}
