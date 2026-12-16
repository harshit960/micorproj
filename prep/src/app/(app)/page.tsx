import { DayView } from '@/components/DayView'
import { getSchedule } from '@/lib/store'

export default async function TodayPage() {
  const { c } = await getSchedule()
  return <DayView n={c.todayN} isToday />
}
