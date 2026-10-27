import { motion } from 'framer-motion'
import { columnColor } from './lib'
import type { Column, Task } from './types'

const DAY = 28

function dayStart(value: string) {
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value)
  date.setHours(0, 0, 0, 0)
  return date
}

function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function GanttView({
  tasks,
  columns,
  onOpen,
  onShowKanban,
}: {
  tasks: Task[]
  columns: Column[]
  onOpen: (id: string) => void
  onShowKanban: () => void
}) {
  const today = dayStart(new Date().toISOString())
  const dated = tasks.filter((task) => task.dueDate)
  const undated = tasks.filter((task) => !task.dueDate)
  const starts = dated.map((task) => dayStart(task.createdAt))
  const ends = dated.map((task) => dayStart(task.dueDate as string))
  const first = starts.reduce((min, date) => (date < min ? date : min), addDays(today, -2))
  const last = ends.reduce((max, date) => (date > max ? date : max), addDays(today, 7))
  const rangeStart = addDays(first, -1)
  const rangeEnd = addDays(last, 2)
  const days: Date[] = []
  for (let cursor = new Date(rangeStart); cursor <= rangeEnd; cursor = addDays(cursor, 1)) days.push(new Date(cursor))
  const width = days.length * DAY
  const todayIndex = days.findIndex((day) => day.getTime() === today.getTime())

  return (
    <div className="min-w-0 flex-1 overflow-auto px-4 pb-6">
      <div className="min-w-full" style={{ width: Math.max(width + 220, 640) }}>
        <div className="sticky top-0 z-10 flex border-b border-stone-200 bg-[#f3efe6]/95 dark:border-stone-800 dark:bg-[#12110f]/95">
          <div className="w-52 shrink-0 px-2 py-2 text-xs tracking-[0.14em] text-stone-500 uppercase">Tarea</div>
          <div className="relative flex">
            {days.map((day) => (
              <div key={day.toISOString()} className="w-7 shrink-0 py-2 text-center text-[10px] text-stone-400">
                {day.getDate()}
              </div>
            ))}
            {todayIndex >= 0 && <div className="absolute top-0 bottom-0 w-px bg-orange-500" style={{ left: todayIndex * DAY + DAY / 2 }} />}
          </div>
        </div>
        {dated.map((task) => {
          const column = columns.find((item) => item.id === task.columnId)
          const accent = column ? columnColor(column) : '#c2410c'
          const start = dayStart(task.createdAt)
          const end = dayStart(task.dueDate as string)
          const from = Math.max(0, Math.round((start.getTime() - rangeStart.getTime()) / 86400000))
          const to = Math.max(from + 1, Math.round((end.getTime() - rangeStart.getTime()) / 86400000) + 1)
          return (
            <button key={task.id} className="flex w-full items-center border-b border-stone-200/70 py-2 text-left dark:border-stone-800" onClick={() => onOpen(task.id)}>
              <span className="w-52 shrink-0 truncate px-2 text-sm">{task.title}</span>
              <span className="relative h-8" style={{ width }}>
                <motion.span
                  className="absolute top-1 h-6 rounded-full px-2 text-[11px] leading-6 text-white"
                  style={{ left: from * DAY, width: Math.max((to - from) * DAY - 4, DAY), background: accent }}
                  initial={{ scaleX: 0.6, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                >
                  {task.dueDate}
                </motion.span>
              </span>
            </button>
          )
        })}
        {dated.length === 0 && (
          <button type="button" className="px-2 py-6 text-left text-sm text-stone-500" onClick={onShowKanban}>
            Ninguna tarea visible tiene fecha límite. Ver el Kanban.
          </button>
        )}
        {undated.length > 0 && (
          <div className="mt-6">
            <p className="px-2 text-xs tracking-[0.14em] text-stone-500 uppercase">Sin fecha</p>
            <div className="mt-2 flex flex-wrap gap-2 px-2">
              {undated.map((task) => (
                <button key={task.id} className="rounded-full px-3 py-1 text-sm ring-1 ring-stone-300 dark:ring-stone-700" onClick={() => onOpen(task.id)}>
                  {task.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
