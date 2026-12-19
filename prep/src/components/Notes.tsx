'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { Entry, VideoLesson } from '@/lib/history'
import type { VideoNote } from '@/lib/notes'
import { trackName } from '@/lib/plan'
import { useHandheld, youtubeAppHref } from './handheld'

type Lesson = Pick<VideoLesson, 'day' | 'title' | 'track' | 'channel' | 'videoId' | 'status'> & { note?: VideoNote }
const tabs = { completed: 'Completed', upcoming: 'Upcoming', logs: 'My logs' }

function StudyCard({ item, open, toggle }: { item: Lesson; open: boolean; toggle: () => void }) {
  const { videoId, title, track, channel, day, note, status } = item
  const handheld = useHandheld()
  return (
    <li className="study-card">
      <button className="study-toggle" onClick={toggle} aria-expanded={open}>
        <span>
          <span className="history-meta">
            <span>Day {day}</span>
            <span>{trackName(track)}</span>
            {status === 'watched' && <span>Quick Concept</span>}
            {!note && <span>Queued</span>}
          </span>
          <strong>{title.replace(' · Interview walkthrough', '')}</strong>
        </span>
        <svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.8" fill="none" aria-hidden="true">
          <path d="m4 7 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div className="study-body">
          {note ? (
            <>
              <div className="small muted">{channel} · {note.source === 'transcript' ? 'Based on the transcript' : 'Topic review · Transcript unavailable'}</div>
              <p>{note.summary}</p>
              {note.sections.map(({ heading, body }) => (
                <section key={heading}>
                  <h3>{heading}</h3>
                  <p>{body}</p>
                </section>
              ))}
              <h3>Worked example</h3>
              <p className="worked-example">{note.example}</p>
              <h3>Interview practice</h3>
              {note.questions.map(({ question, answer }) => (
                <details className="recall" key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </>
          ) : (
            <p>This video is in the daily notes queue. You can rewatch it while the notes are being prepared.</p>
          )}
          <div className="history-links">
            <Link href={`/day/${day}`}>Day {day}</Link>
            <a href={youtubeAppHref(videoId, handheld)} target="_blank" rel="noreferrer">Watch video ↗</a>
            {note?.cue !== undefined && (
              <a href={`https://www.youtube.com/watch?v=${videoId}&t=${note.cue}s`} target="_blank" rel="noreferrer">
                Jump to {Math.floor(note.cue / 60)}:{String(note.cue % 60).padStart(2, '0')} ↗
              </a>
            )}
          </div>
        </div>
      )}
    </li>
  )
}

export function Notes({ videos, logs, focus }: { videos: Lesson[]; logs: Entry[]; focus?: string }) {
  const linked = videos.find(v => v.videoId === focus)
  const completed = videos.filter(v => v.status !== 'upcoming')
  const upcoming = videos.filter(v => v.status === 'upcoming')
  const [tab, setTab] = useState(linked?.status === 'upcoming' ? 'upcoming' : 'completed')
  const [expanded, setExpanded] = useState(linked?.videoId ?? completed.find(v => v.note)?.videoId)
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const matches = (fields: unknown[]) => fields.join(' ').toLowerCase().includes(query)
  const filtered = (tab === 'completed' ? completed : upcoming).filter(v => {
    const n = v.note
    return matches([v.title, v.track, v.channel, 'Day ' + v.day, n?.summary, ...(n?.sections.flatMap(s => [s.heading, s.body]) ?? []), n?.example, ...(n?.questions.flatMap(q => [q.question, q.answer]) ?? [])])
  })
  if (linked && filtered.includes(linked)) {
    filtered.splice(filtered.indexOf(linked), 1)
    filtered.unshift(linked)
  }
  const personal = logs.filter(e => matches([e.title, e.text, 'Day ' + e.day]))
  const count = { completed: completed.length, upcoming: upcoming.length, logs: logs.length }
  const empty = tab === 'logs' ? !personal.length : !filtered.length

  return (
    <>
      <h1 className="display">Notes</h1>
      <p className="lede">Review the lesson and its worked example. Tap an interview question to reveal the answer.</p>
      <input className="input history-search" aria-label="Search notes" type="search" placeholder="Search notes by topic or keyword" value={search} onChange={e => setSearch(e.target.value)} />
      <div className="chips" role="group" aria-label="Notes collection">
        {Object.entries(tabs).map(([key, label]) => (
          <button key={key} className="chip" aria-pressed={tab === key} onClick={() => setTab(key)}>
            {label} {count[key as keyof typeof count]}
          </button>
        ))}
      </div>
      {empty && (
        <p className="empty">
          {query ? 'No matches in this collection.' : tab === 'logs' ? 'Notes you write in your daily log will appear here.'
            : tab === 'upcoming' ? 'The daily agent prepares upcoming lessons when all watched videos have notes.'
              : 'Finish a video task or mark a Quick Concept watched to add it to your daily notes queue.'}
        </p>
      )}
      <ul className="history-list">
        {tab === 'logs' ? personal.map(e => (
          <li className="activity-entry" key={e.id}>
            <Link className="small" href={`/day/${e.day}`}>Day {e.day}</Link>
            <h3>{e.title}</h3>
            <p className="log-text">{e.text}</p>
          </li>
        )) : filtered.map(v => (
          <StudyCard key={v.videoId} item={v} open={expanded === v.videoId}
            toggle={() => setExpanded(expanded === v.videoId ? undefined : v.videoId)} />
        ))}
      </ul>
    </>
  )
}
