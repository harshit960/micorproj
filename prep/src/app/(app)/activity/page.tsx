import type { Metadata } from 'next'
import { Activity } from '@/components/Activity'
import { history } from '@/lib/history'
import { DAYS } from '@/lib/plan'
import { getSchedule } from '@/lib/store'

export const metadata: Metadata = { title: 'Activity' }

export default async function ActivityPage() {
  const { s, c, days } = await getSchedule()
  return <Activity entries={history(DAYS, days)} today={c.today} tz={s.tz} />
}
