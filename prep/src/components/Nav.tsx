'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const items = [
  { href: '/', label: 'Today', d: 'M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z' },
  { href: '/plan', label: 'Plan', d: 'M4 20V10m5 10V6m5 14v-8m5 8V4' },
  { href: '/activity', label: 'Activity', d: 'M3 12a9 9 0 1 0 2.6-6.4L3 8m0-5v5h5m4-1v5l3 2' },
  { href: '/notes', label: 'Notes', d: 'M5 3h14v18H5zM3 8h4m-4 8h4m3-8h5m-5 4h5m-5 4h3' },
  { href: '/progress', label: 'Progress', d: 'M4 19h16M6 15l4-5 4 3 5-7' },
]

const tools = [
  { href: '/library', label: 'Library', d: 'M5 4h4v16H5zM11 4h4v16h-4zM16.5 5.5l3.5-1 3 15-3.5 1z' },
  { href: '/settings', label: 'Settings', d: 'M4 7h10m4 0h2M4 17h4m4 0h8M14 5v4M8 15v4' },
]

export function Nav({ secondary = false }: { secondary?: boolean }) {
  const path = usePathname()
  const active = (href: string) => (href === '/' ? path === '/' || path.startsWith('/day/') : path.startsWith(href))
  return (
    <nav className={secondary ? 'nav-tools' : 'nav'} aria-label={secondary ? 'Resources' : 'Main'}>
      {(secondary ? tools : items).map((it) => (
        <Link key={it.href} href={it.href} aria-current={active(it.href) ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={it.d} />
          </svg>
          {it.label}
        </Link>
      ))}
    </nav>
  )
}
