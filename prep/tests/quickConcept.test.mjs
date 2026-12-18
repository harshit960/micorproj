import assert from 'node:assert/strict'
import test from 'node:test'
import plan from '../src/data/plan.json' with { type: 'json' }
import { quickConcepts, isQuickConcept, hasWatched, remainingMinutes } from '../src/lib/quickConcept.ts'
import { studyDay } from '../src/lib/schedule.ts'

const days = plan.weeks.flatMap(w => w.days)
const today = '2026-03-01'
const video = { id: 'test', kind: 'video', track: 'cs', videoId: 'sample', mins: 50, duration: '20:00' }

test('uses video runtime, excludes DSA, invalid metadata and videos over 20 minutes', () => {
  assert.ok(isQuickConcept(video))
  for (const change of [
    { kind: 'problem' }, { track: 'dsa' }, { videoId: '' }, { duration: undefined },
    { duration: '0:00' }, { duration: '2:65' }, { duration: '20:01' }, { duration: '1:03:00' },
  ]) {
    assert.equal(isQuickConcept({ ...video, ...change }), false)
  }
})

test('suggests a stable 15–20 minute pick across the full course and rotates daily', () => {
  const picks = quickConcepts(days, new Map(), today)
  assert.ok(picks.some(p => p.day > 140))
  assert.ok(picks.every(p => p.track !== 'dsa'))
  assert.ok(parseInt(picks[0].duration) >= 15)
  assert.deepEqual(quickConcepts(days, new Map(), today), picks)
  assert.notEqual(quickConcepts(days, new Map(), '2026-03-02')[0].videoId, picks[0].videoId)
})

test('skips completed tasks and watched videos, falls back to short clips and handles exhaustion', () => {
  const short = { ...video, id: 'short', videoId: 'shortVid', duration: '4:15' }
  const course = [{ n: 1, tasks: [short] }, { n: 2, tasks: [video] }]
  const progress = new Map([[2, { done: [video.id] }]])
  assert.deepEqual(quickConcepts(course, progress, today).map(p => p.id), ['short'])
  progress.set(1, { done: [], watched: [short.videoId] })
  assert.deepEqual(quickConcepts(course, progress, today), [])
})

test('watching reduces practice time without completing the day or hiding a replacement video', () => {
  const task = { ...video, duration: '16:50' }
  const progress = new Map([[1, { done: [], watched: [video.videoId] }]])
  const course = [{ n: 1, tasks: [task] }, { n: 2, tasks: [] }]
  assert.equal(remainingMinutes(task, hasWatched(task, progress.get(1).watched)), 33)
  assert.equal(remainingMinutes(task, false), 50)
  assert.equal(studyDay(course, progress, 5, () => false).todayN, 1)
  task.videoId = 'replacement'
  assert.equal(quickConcepts(course, progress, today)[0].videoId, 'replacement')
})
