import type { Day } from './plan'
import type { DayDoc } from './db'

// The calendar limits how far Today can advance. Work done ahead still counts.
// Keep a newly completed day open for logging until the next local midnight.
export function studyDay(
  plan: Day[],
  days: ReadonlyMap<number, Pick<DayDoc, 'done' | 'completedAt'>>,
  rawN: number,
  completedToday: (at: Date) => boolean,
) {
  const limit = Math.max(1, rawN)
  for (const day of plan) {
    const doc = days.get(day.n)
    const complete = day.tasks.every(t => t.optional || doc?.done.includes(t.id))
    if (day.n === plan.length) return { todayN: day.n, finished: complete && rawN >= day.n }
    if (!complete || day.n === limit || (doc?.completedAt && completedToday(doc.completedAt))) {
      return { todayN: day.n, finished: false }
    }
  }
  throw new Error('Expected a nonempty study plan')
}
