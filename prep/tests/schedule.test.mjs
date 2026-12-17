import test from 'node:test'
import assert from 'node:assert/strict'
import { studyDay } from '../src/lib/schedule.ts'
import { todayIn } from '../src/lib/time.ts'
import plan from '../src/data/plan.json' with { type: 'json' }

const days = plan.weeks.flatMap(w => w.days)
const complete = n => ({ done: days[n - 1].tasks.filter(t => !t.optional).map(t => t.id) })
const position = (raw, entries, date = '2026-06-01') =>
  studyDay(days, new Map(entries), raw, at => todayIn('Asia/Kolkata', at) === date)

test('missing and partially checked days block progress even past the original end', () => {
  assert.deepEqual(position(300, []), { todayN: 1, finished: false })
  const partial = complete(2)
  partial.done.pop()
  partial.completedAt = new Date(0)
  assert.equal(position(300, [[1, complete(1)], [2, partial], [3, complete(3)]]).todayN, 2)
})

test('late completion stays open for logging until local midnight', () => {
  const entries = [[1, { ...complete(1), completedAt: new Date('2026-06-01T18:29:59Z') }]]
  assert.equal(position(20, entries).todayN, 1)
  assert.equal(position(21, entries, '2026-06-02').todayN, 2)
})

test('early work respects the start date and calendar limit', () => {
  const entries = [[1, complete(1)], [2, complete(2)]]
  assert.equal(position(-3, entries).todayN, 1)
  assert.equal(position(2, entries).todayN, 2)
  assert.equal(position(12, entries).todayN, 3)
})

test('optional tasks never block completion and reopening any required task holds Today', () => {
  const entries = days.map(d => [d.n, complete(d.n)])
  assert.deepEqual(position(200, entries), { todayN: 182, finished: true })
  entries.at(-1)[1].done.pop()
  assert.deepEqual(position(200, entries), { todayN: 182, finished: false })
  entries[6][1].done.pop()
  assert.equal(position(200, entries).todayN, 7)
})

test('every day has required work and video links match the player', () => {
  assert.equal(days.length, 182)
  days.forEach((d, i) => {
    assert.equal(d.n, i + 1)
    assert.ok(complete(d.n).done.length)
    assert.equal(new Set(d.tasks.map(t => t.id)).size, d.tasks.length)
    for (const t of d.tasks.filter(t => t.kind === 'video')) {
      assert.match(t.videoId, /^[\w-]{11}$/)
      assert.equal(new URL(t.url).searchParams.get('v'), t.videoId)
      assert.ok(t.mins > 0 && t.channel)
    }
  })
})

test('DSA sessions put a timed attempt before the walkthrough and a follow-up after it', () => {
  let sessions = 0
  for (const { tasks } of days) {
    for (const [i, t] of tasks.entries()) {
      if (t.neetcodeId) {
        assert.equal(t.kind, 'problem')
        assert.match(t.neetcodeId, /^[\w-]{11}$/)
      }
      if (t.kind !== 'video' || t.track !== 'dsa') continue
      sessions++
      assert.equal(t.channel, 'NeetCode')
      assert.equal(tasks[i - 1]?.kind, 'problem')
      assert.equal(tasks[i + 1]?.kind, 'problem')
      assert.ok(t.note)
    }
  }
  assert.equal(sessions, 33)
})
