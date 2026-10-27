import { PROJECT_COLORS, type Column, type Project, type Subtask, type Task } from './types'

export function uid() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function nowIso() {
  return new Date().toISOString()
}

const COLUMN_DEFAULTS: Record<string, string> = {
  'Por hacer': PROJECT_COLORS[6],
  'En progreso': PROJECT_COLORS[0],
  'En revisión': PROJECT_COLORS[1],
  Hecho: PROJECT_COLORS[7],
}

export function columnColor(column: Pick<Column, 'title' | 'isDone' | 'color'>) {
  if (column.color) return column.color
  if (column.isDone) return PROJECT_COLORS[7]
  return COLUMN_DEFAULTS[column.title] ?? PROJECT_COLORS[6]
}

export function defaultColumns(): Column[] {
  return [
    { id: uid(), title: 'Por hacer', order: 0, isDone: false, color: PROJECT_COLORS[6] },
    { id: uid(), title: 'En progreso', order: 1, isDone: false, color: PROJECT_COLORS[0] },
    { id: uid(), title: 'En revisión', order: 2, isDone: false, color: PROJECT_COLORS[1] },
    { id: uid(), title: 'Hecho', order: 3, isDone: true, color: PROJECT_COLORS[7] },
  ]
}

export function taskLiveMs(task: Task, now = Date.now()) {
  let ms = task.timeSpentMs
  if (task.timerStartedAt) ms += now - new Date(task.timerStartedAt).getTime()
  return Math.max(0, ms)
}

export function formatDuration(ms: number) {
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`
  return `${m}:${String(s).padStart(2, '0')}`
}

export function isOverdue(dueDate: string | null, done: boolean) {
  if (!dueDate || done) return false
  const end = new Date(dueDate)
  end.setHours(23, 59, 59, 999)
  return end.getTime() < Date.now()
}

export function projectStats(
  project: Project,
  tasks: Task[],
  subtasks: Subtask[],
  now = Date.now(),
) {
  const projectTasks = tasks.filter((t) => t.projectId === project.id)
  const doneCol = project.columns.find((c) => c.isDone)
  let total = 0
  let done = 0
  for (const task of projectTasks) {
    const subs = subtasks.filter((s) => s.taskId === task.id)
    if (subs.length === 0) {
      total += 1
      if (doneCol && task.columnId === doneCol.id) done += 1
    } else {
      total += subs.length
      done += subs.filter((s) => s.done).length
    }
  }
  const progress = total === 0 ? 0 : Math.round((done / total) * 100)
  const timeMs = projectTasks.reduce((sum, task) => sum + taskLiveMs(task, now), 0)
  const dues = projectTasks
    .map((t) => t.dueDate)
    .filter((d): d is string => Boolean(d))
    .sort()
  return {
    progress,
    timeMs,
    taskCount: projectTasks.length,
    nearestDue: dues[0] ?? null,
  }
}

export function taskIsDone(task: Task, project: Project, subtasks: Subtask[]) {
  const subs = subtasks.filter((s) => s.taskId === task.id)
  if (subs.length > 0) return subs.every((s) => s.done)
  const doneCol = project.columns.find((c) => c.isDone)
  return Boolean(doneCol && task.columnId === doneCol.id)
}
