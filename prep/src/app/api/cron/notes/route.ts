import { timingSafeEqual } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { cols } from '@/lib/db'
import { lessons } from '@/lib/history'
import { noteQueue, parseVideoNote } from '@/lib/notes'
import { DAYS } from '@/lib/plan'

export const dynamic = 'force-dynamic'

function authorized(req: Request) {
  const secret = process.env.BLOCK26_NOTES_TOKEN
  if (!secret) return false
  const supplied = Buffer.from(req.headers.get('authorization') ?? '')
  const expected = Buffer.from('Bearer ' + secret)
  return supplied.length === expected.length && timingSafeEqual(supplied, expected)
}

export async function GET(req: Request) {
  if (!authorized(req)) return new Response(null, { status: 401 })
  const { days, videoNotes } = await cols()
  const [docs, ids] = await Promise.all([
    days.find({}, { projection: { done: 1, watched: 1 } }).toArray(),
    videoNotes.distinct('_id', { sections: { $exists: true } }),
  ])
  const videos = lessons(DAYS, new Map(docs.map(d => [d._id, d])))
  return Response.json(noteQueue(videos, new Set(ids)), { headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(req: Request) {
  if (!authorized(req)) return new Response(null, { status: 401 })
  if (Number(req.headers.get('content-length')) > 32768) return new Response(null, { status: 413 })
  const input: unknown = await req.json().catch(() => null)
  const note = parseVideoNote(input, lessons(DAYS, new Map()))
  if (!note) return Response.json({ error: 'Invalid course note' }, { status: 400 })
  const { videoNotes } = await cols()
  const result = await videoNotes.updateOne(
    { _id: note.videoId },
    { $setOnInsert: { ...note, createdAt: new Date() } },
    { upsert: true },
  )
  // A previously generated short note can be expanded once. Existing guides are immutable.
  const created = !!result.upsertedCount || !!(await videoNotes.updateOne(
    { _id: note.videoId, sections: { $exists: false } },
    { $set: note, $unset: { points: '', question: '', answer: '' } },
  )).modifiedCount
  if (created) revalidatePath('/notes')
  return Response.json({ videoId: note.videoId, created })
}
