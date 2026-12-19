import type { Metadata } from 'next'
import { Notes } from '@/components/Notes'
import { cols } from '@/lib/db'
import { history, lessons } from '@/lib/history'
import { DAYS } from '@/lib/plan'
import { getSchedule } from '@/lib/store'

export const metadata: Metadata = { title: 'Notes' }

export default async function NotesPage({ searchParams }: PageProps<'/notes'>) {
  const { video } = await searchParams
  const { days } = await getSchedule()
  const docs = await (await cols()).videoNotes.find({ sections: { $exists: true } }, { projection: { _id: 0, createdAt: 0 } }).toArray()
  const notes = new Map(docs.map(doc => [doc.videoId, doc]))
  const entries = history(DAYS, days)
  const order = new Map(entries.map((e, i) => [e.videoId, i]))
  const videos = lessons(DAYS, days)
    .filter(v => v.status !== 'upcoming' || notes.has(v.videoId))
    .map(({ videoId, day, title, track, channel, status }) => ({
      videoId, day, title, track, channel, status, note: notes.get(videoId),
    }))
    .sort((a, b) => (order.get(a.videoId) ?? Number.MAX_SAFE_INTEGER) - (order.get(b.videoId) ?? Number.MAX_SAFE_INTEGER))
  const logs = entries.filter(e => e.kind === 'log' && e.text?.trim())
  const focus = typeof video === 'string' ? video : undefined
  return <Notes key={focus ?? 'all'} videos={videos} logs={logs} focus={focus} />
}
