'use client'

import { useState } from 'react'
import type { Task } from '@/lib/plan'
import { remainingMinutes } from '@/lib/quickConcept'
import { fmtMinutes } from '@/lib/time'

export function VideoMeta({ task, watched, done }: { task: Task; watched: boolean; done: boolean }) {
  const time = fmtMinutes(remainingMinutes(task, watched))
  const progress = watched ? (done ? 'Watched' : `Watched · ${time} practice left`) : `${time} planned`
  return <span>{[task.channel, task.duration, progress].filter(Boolean).join(' · ')}</span>
}

export function VideoEmbed({ id, title, channel, duration, autoplay = false }: { autoplay?: boolean; id: string; title: string; channel?: string; duration?: string }) {
  const [on, setOn] = useState(autoplay)
  return (
    <div className="video">
      <div className="video-frame">
        {on ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
            <button type="button" className="video-play" onClick={() => setOn(true)} aria-label={`Play ${title}`} />
          </>
        )}
      </div>
      {channel && (
        <div className="video-cap">
          <span>{title}</span>
          <span className="tnum">{channel}{duration ? `, ${duration}` : ''}</span>
        </div>
      )}
    </div>
  )
}
