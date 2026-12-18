'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { Entry } from '@/lib/history'
import { trackName } from '@/lib/plan'
import { fmtDate, fmtMinutes } from '@/lib/time'

const kinds = { all: 'All', video: 'Videos', problem: 'Problems', practice: 'Practice', contest: 'Contests', read: 'Reading', log: 'Logs' }
const labels = { video: 'Video', problem: 'Problem', practice: 'Practice', contest: 'Contest', read: 'Reading', log: 'Study log' }

export function Activity({ entries, today, tz }: { entries: Entry[]; today: string; tz: string }) {
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  const counts = new Map<string, number>()
  const groups = new Map<string, Entry[]>()
  const query = search.trim().toLowerCase()
  for (const entry of entries) {
    const { kind, at, title, channel, day, track, text } = entry
    counts.set(kind, (counts.get(kind) ?? 0) + 1)
    if (filter !== 'all' && filter !== kind) continue
    if (query && ![title, channel, track, text, 'Day ' + day].join(' ').toLowerCase().includes(query)) continue
    const key = at === null ? 'Earlier' : date.format(at)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(entry)
  }

  const completed = entries.filter(e => e.kind !== 'log' && !e.watchOnly).length
  return (
    <>
      <h1 className="display">Activity</h1>
      <div className="stats">
        <div className="stat"><b>{completed}</b><span>Tasks done</span></div>
        <div className="stat"><b>{counts.get('video') ?? 0}</b><span>Videos watched</span></div>
        <div className="stat"><b>{counts.get('problem') ?? 0}</b><span>Problems solved</span></div>
      </div>
      {entries.length > 0 && (
        <>
          <input className="input history-search" type="search" aria-label="Search activity" placeholder="Search activity or study day" value={search} onChange={e => setSearch(e.target.value)} />
          <div className="chips" role="group" aria-label="Filter activity">
            {Object.entries(kinds).map(([id, name]) => (id === 'all' || counts.has(id)) && (
              <button key={id} className="chip" aria-pressed={filter === id} onClick={() => setFilter(id)}>{name}</button>
            ))}
          </div>
        </>
      )}
      {Array.from(groups, ([key, rows]) => (
        <section className="section" key={key}>
          <div className="section-head">
            <h2 className="h2">{key === 'Earlier' ? 'Earlier' : key === today ? 'Today' : fmtDate(key, { day: 'numeric', month: 'short', year: 'numeric' })}</h2>
            {key === 'Earlier' && <span className="small muted">Date unavailable</span>}
          </div>
          <ul className="history-list">
            {rows.map(e => (
              <li key={e.id} className="activity-entry">
                <div className="history-meta">
                  <span>{e.watchOnly ? 'Quick Concept' : labels[e.kind]}</span>
                  {e.track && <span>{trackName(e.track)}</span>}
                  {e.difficulty && <span>{e.difficulty}</span>}
                  {e.minutes ? <span>{fmtMinutes(e.minutes)}</span> : null}
                  {e.at !== null && <time className="tnum" dateTime={new Date(e.at).toISOString()}>{time.format(e.at)}</time>}
                </div>
                <h3>{e.title}</h3>
                {e.text && <p className="log-text">{e.text}</p>}
                <div className="history-links">
                  <Link href={`/day/${e.day}`}>Day {e.day}</Link>
                  {e.videoId && <Link href={`/notes?video=${e.videoId}`}>Notes</Link>}
                  {e.watchOnly && <span className="muted">Practice left</span>}
                  {e.kind === 'problem' && e.url && <a href={e.url} target="_blank" rel="noreferrer">LeetCode ↗</a>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!groups.size && (entries.length ? <p className="empty">No matching activity.</p> : (
        <p className="empty">Check off a task, mark a Quick Concept watched or save a study log on <Link href="/">Today</Link> to see it here.</p>
      ))}
    </>
  )
}
