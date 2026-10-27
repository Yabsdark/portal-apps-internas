export type Priority = 'baja' | 'media' | 'alta' | 'urgente'
export type Theme = 'light' | 'dark'

export interface Column {
  id: string
  title: string
  order: number
  isDone: boolean
  color?: string
}

export interface Project {
  id: string
  name: string
  description: string
  color: string
  columns: Column[]
  createdAt: string
  updatedAt: string
}

export interface Task {
  id: string
  projectId: string
  columnId: string
  title: string
  description: string
  priority: Priority
  labelIds: string[]
  dueDate: string | null
  order: number
  timeSpentMs: number
  timerStartedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface Subtask {
  id: string
  taskId: string
  title: string
  done: boolean
  order: number
}

export interface Label {
  id: string
  name: string
  color: string
}

export interface Filters {
  query: string
  priority: Priority | 'todas'
  labelId: string
  columnId: string
  overdueOnly: boolean
}

export const PROJECT_COLORS = [
  '#c2410c',
  '#0f766e',
  '#1d4ed8',
  '#7c3aed',
  '#be123c',
  '#a16207',
  '#334155',
  '#047857',
]

export const PRIORITIES: Priority[] = ['baja', 'media', 'alta', 'urgente']

export const emptyFilters: Filters = {
  query: '',
  priority: 'todas',
  labelId: 'todas',
  columnId: 'todas',
  overdueOnly: false,
}
