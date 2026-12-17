import type { Task } from '@/lib/plan'
import { youtubeAppHref, type Handheld } from './handheld'

export function TaskGuidance({ task, handheld }: { task: Task; handheld: Handheld }) {
  if (task.kind === 'video' && task.track === 'dsa') {
    return (
      <details className="task-note">
        <summary>After your attempt · Watch, recode and explain</summary>
        <p>{task.note}</p>
      </details>
    )
  }
  return (
    <>
      {task.note && <p className="task-note">{task.note}</p>}
      {task.neetcodeId && (
        <a className="extra-link" href={youtubeAppHref(task.neetcodeId, handheld)} target="_blank" rel="noreferrer">
          NeetCode video solution · Optional
        </a>
      )}
    </>
  )
}
