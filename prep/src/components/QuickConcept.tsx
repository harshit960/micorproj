'use client'

import Link from 'next/link'
import { useEffect, useState, useTransition } from 'react'
import { setConceptWatched } from '@/app/actions'
import type { Concept } from '@/lib/quickConcept'
import { trackName } from '@/lib/plan'
import { useHandheld, youtubeAppHref } from './handheld'
import { VideoEmbed } from './VideoEmbed'

const selectionKey = 'block26.quickConcept'

export function QuickConcept({ items }: { items: Concept[] }) {
  const handheld = useHandheld()
  const [selected, setSelected] = useState<string | null>(null)
  const [playing, setPlaying] = useState<string | null>(null)
  const [saved, setSaved] = useState<Concept | null>(null)
  const [pending, start] = useTransition()
  const [error, setError] = useState(false)

  // Returning from the YouTube app can reload the tab. Keep the same pick if still eligible.
  useEffect(() => {
    try { setSelected(sessionStorage.getItem(selectionKey)) } catch { /* Storage unavailable */ }
  }, [])

  const index = Math.max(0, items.findIndex(item => item.videoId === selected))
  const pick = items[index]
  const open = pick && playing === pick.videoId

  function select(id: string | null) {
    setSelected(id)
    setPlaying(null)
    setError(false)
    try {
      if (id) sessionStorage.setItem(selectionKey, id)
      else sessionStorage.removeItem(selectionKey)
    } catch { /* In-memory selection still works. */ }
  }

  function save(item: Concept, watched: boolean) {
    setError(false)
    start(async () => {
      try {
        await setConceptWatched(item.day, item.videoId, watched)
        setSaved(watched ? item : null)
        select(watched ? null : item.videoId)
      } catch {
        setError(true)
      }
    })
  }

  const watch = (
    <>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
        <path d="M3 1.5v13L14 8z" />
      </svg>
      Watch {pick?.duration}
    </>
  )

  return (
    <section className="quick" aria-labelledby="quick-heading">
      <div className="quick-top">
        <h2 id="quick-heading">Quick Concept</h2>
        {items.length > 1 && (
          <button className="btn quiet" disabled={pending} onClick={() => select(items[(index + 1) % items.length].videoId)}>
            <svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
              <path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-1 4-3m4-6c1-2 2-3 4-3h3m-3-3 3 3-3 3" />
            </svg>
            Another
          </button>
        )}
      </div>
      {pick ? (
        <>
          <div aria-live="polite" aria-atomic="true">
            <h3>{pick.title}</h3>
            <div className="small muted">
              {trackName(pick.track)} · {pick.channel} · <Link href={`/day/${pick.day}`}>Day {pick.day}</Link>
            </div>
          </div>
          {open && (
            <VideoEmbed key={pick.videoId} id={pick.videoId} title={pick.title} autoplay />
          )}
          <div className="row">
            {handheld || open ? (
              <a className="btn tnum" href={youtubeAppHref(pick.videoId, handheld)} target="_blank" rel="noreferrer"
                onClick={() => select(pick.videoId)}>
                {open ? 'YouTube' : watch}
              </a>
            ) : (
              <button className="btn tnum" onClick={() => { select(pick.videoId); setPlaying(pick.videoId) }}>
                {watch}
              </button>
            )}
            <button className="btn ghost" disabled={pending} onClick={() => save(pick, true)}>
              {pending ? 'Saving…' : 'Mark watched'}
            </button>
            {open && <button className="btn quiet" onClick={() => setPlaying(null)}>Close</button>}
          </div>
        </>
      ) : (
        <p className="small">You’ve watched every non-DSA video up to 20 minutes.</p>
      )}
      {saved && (
        <div className="quick-saved small" role="status">
          <span>Watched · Practice stays on <Link href={`/day/${saved.day}`}>Day {saved.day}</Link>. <Link href={`/notes?video=${saved.videoId}`}>Notes</Link></span>
          <button className="btn quiet" disabled={pending} onClick={() => save(saved, false)}>Undo</button>
        </div>
      )}
      {error && <p className="status error" role="alert">Couldn’t save. Check your connection and try again.</p>}
    </section>
  )
}
