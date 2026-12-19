import assert from 'node:assert/strict'
import test from 'node:test'
import { history, lessons } from '../src/lib/history.ts'
import { noteQueue, parseVideoNote } from '../src/lib/notes.ts'
import plan from '../src/data/plan.json' with { type: 'json' }

const days = plan.weeks.flatMap(w => w.days)
const videos = lessons(days, new Map())
const first = days[0].tasks.find(t => t.kind === 'video' && t.track === 'cs')
const problem = days[0].tasks.find(t => t.kind === 'problem')
const legacy = { _id: 1, done: [problem.id], completedAt: new Date() }
const yesterday = new Date('2026-12-17T21:00Z')
const today = new Date('2026-12-18T21:00Z')
const log = { updatedAt: yesterday, minutes: 50, note: 'private journal' }

test('all tasks, including optional contests, are represented once without inventing historical dates', () => {
  const docs = new Map(days.map(d => [d.n, { _id: d.n, done: d.tasks.map(t => t.id) }]))
  const entries = history(days, docs)
  assert.equal(entries.length, days.flatMap(d => d.tasks).length)
  assert.equal(new Set(entries.map(e => e.id)).size, entries.length)
  assert.ok(entries.every(e => e.at === null))
  assert.ok(entries.some(e => e.kind === 'contest'))
  assert.ok(entries.some(e => e.kind === 'practice'))
  assert.equal(history(days, new Map([[1, legacy]]))[0].at, null)
})

test('Quick Concept and task completion merge, undo restores the watch and a new video does not inherit it', () => {
  const doc = { _id: 1, done: [], watched: [first.videoId], watchedAt: { [first.videoId]: yesterday } }
  const docs = new Map([[1, doc]])
  assert.equal(history(days, docs)[0].watchOnly, true)
  doc.done.push(first.id)
  doc.doneAt = { [first.id]: today }
  const entries = history(days, docs)
  assert.equal(entries.length, 1)
  assert.equal(entries[0].at, today.getTime())
  assert.equal(entries[0].watchOnly, false)
  doc.done = []
  assert.equal(history(days, docs)[0].at, yesterday.getTime())
  doc.watched = ['differentVideo']
  assert.deepEqual(history(days, docs), [])
})

test('activity sorts by actual date and keeps logs out of the agent queue', () => {
  const docs = new Map([[1, { ...legacy, log, doneAt: { [problem.id]: today } }]])
  const entries = history(days, docs)
  assert.deepEqual(entries.map(e => e.kind), ['problem', 'log'])
  assert.equal(entries[1].text, log.note)
  assert.ok(!JSON.stringify(lessons(days, docs)).includes(log.note))
})

test('agent prioritizes every completed or watched video and only prepares upcoming lessons once caught up', () => {
  const docs = new Map([[1, { ...legacy, watched: [first.videoId], done: [days[0].tasks.find(t => t.track === 'dsa' && t.kind === 'video').id] }]])
  const course = lessons(days, docs)
  const ready = new Set()
  const batch = noteQueue(course, ready)
  assert.deepEqual(batch.videos.map(v => v.status), ['completed', 'watched'])
  ready.add(first.videoId)
  assert.equal(noteQueue(course, ready).pending, 1)
  ready.add(batch.videos[0].videoId)
  assert.deepEqual(noteQueue(course, ready).videos, course.slice(2, 4))
  assert.deepEqual(noteQueue(course, new Set(course.map(v => v.videoId))).videos, [])
  assert.equal(new Set(videos.map(v => v.videoId)).size, videos.length)
})

test('agent accepts only course notes with bounded fields and valid timestamps', () => {
  const note = { videoId: first.videoId, source: 'transcript', summary: 'Threads', sections: ['Stack', 'Shared memory', 'Isolation', 'Switching'].map(heading => ({ heading, body: 'Content' })), example: 'Worker pool', questions: ['Why?', 'When?'].map(question => ({ question, answer: 'Concurrency' })), cue: 95 }
  assert.deepEqual(parseVideoNote({ ...note, arbitrary: 'drop me' }, videos), note)
  for (const change of [{ videoId: 'unknown' }, { source: 'other' }, { source: 'study' }, { questions: [] }, { sections: ['one'] }, { cue: 9999 }, { cue: -1 }, { example: 'a'.repeat(2401) }]) {
    assert.equal(parseVideoNote({ ...note, ...change }, videos), null)
  }
})
