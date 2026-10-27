import { create } from 'zustand'
import { defaultColumns, nowIso, uid } from './lib'
import { PROJECT_COLORS } from './types'
import type { BackupData } from './backup'
import type { Label, Priority, Project, Subtask, Task, Theme } from './types'

interface State {
  projects: Project[]
  tasks: Task[]
  subtasks: Subtask[]
  labels: Label[]
  theme: Theme
  addProject: (input: { name: string; description: string; color: string }) => string
  updateProject: (id: string, patch: Partial<Pick<Project, 'name' | 'description' | 'color'>>) => void
  deleteProject: (id: string) => void
  addColumn: (projectId: string) => void
  renameColumn: (projectId: string, columnId: string, title: string) => void
  setColumnColor: (projectId: string, columnId: string, color: string) => void
  deleteColumn: (projectId: string, columnId: string) => void
  reorderColumns: (projectId: string, activeId: string, overId: string) => void
  addTask: (projectId: string, columnId: string) => string
  updateTask: (id: string, patch: Partial<Pick<Task, 'title' | 'description' | 'priority' | 'dueDate' | 'labelIds' | 'columnId'>>) => void
  deleteTask: (id: string) => void
  moveTask: (taskId: string, columnId: string, overTaskId: string | null) => void
  toggleTimer: (taskId: string) => void
  addSubtask: (taskId: string, title: string) => void
  toggleSubtask: (id: string) => void
  renameSubtask: (id: string, title: string) => void
  deleteSubtask: (id: string) => void
  addLabel: (name: string, color: string) => void
  updateLabel: (id: string, patch: Partial<Pick<Label, 'name' | 'color'>>) => void
  deleteLabel: (id: string) => void
  setTheme: (theme: Theme) => void
  restore: (data: BackupData) => void
}

function touch(project: Project): Project {
  return { ...project, updatedAt: nowIso() }
}

export const useStore = create<State>()((set) => ({
      projects: [],
      tasks: [],
      subtasks: [],
      labels: [],
      theme: 'dark',
      addProject: ({ name, description, color }) => {
        const id = uid()
        const project: Project = {
          id,
          name: name.trim() || 'Sin título',
          description,
          color,
          columns: defaultColumns(),
          createdAt: nowIso(),
          updatedAt: nowIso(),
        }
        set((s) => ({ projects: [project, ...s.projects] }))
        return id
      },
      updateProject: (id, patch) =>
        set((s) => ({
          projects: s.projects.map((p) => (p.id === id ? touch({ ...p, ...patch }) : p)),
        })),
      deleteProject: (id) =>
        set((s) => ({
          projects: s.projects.filter((p) => p.id !== id),
          tasks: s.tasks.filter((t) => t.projectId !== id),
          subtasks: s.subtasks.filter((sub) => s.tasks.find((t) => t.id === sub.taskId)?.projectId !== id),
        })),
      addColumn: (projectId) =>
        set((s) => ({
          projects: s.projects.map((p) => {
            if (p.id !== projectId) return p
            const order = p.columns.length
            return touch({
              ...p,
              columns: [
                ...p.columns,
                {
                  id: uid(),
                  title: 'Nueva columna',
                  order,
                  isDone: false,
                  color: PROJECT_COLORS.find((c) => !p.columns.some((col) => col.color === c)) ?? PROJECT_COLORS[6],
                },
              ],
            })
          }),
        })),
      renameColumn: (projectId, columnId, title) =>
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touch({
                  ...p,
                  columns: p.columns.map((c) => (c.id === columnId ? { ...c, title } : c)),
                })
              : p,
          ),
        })),
      setColumnColor: (projectId, columnId, color) =>
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === projectId
              ? touch({
                  ...p,
                  columns: p.columns.map((c) => (c.id === columnId ? { ...c, color } : c)),
                })
              : p,
          ),
        })),
      deleteColumn: (projectId, columnId) =>
        set((s) => ({
          projects: s.projects.map((p) => {
            if (p.id !== projectId || p.columns.length <= 1) return p
            const remaining = p.columns.filter((c) => c.id !== columnId)
            if (!remaining.some((c) => c.isDone)) {
              const last = remaining[remaining.length - 1]
              remaining[remaining.length - 1] = { ...last, isDone: true }
            }
            return touch({
              ...p,
              columns: remaining.map((c, i) => ({ ...c, order: i })),
            })
          }),
          tasks: s.tasks.map((t) => {
            if (t.projectId !== projectId || t.columnId !== columnId) return t
            const project = s.projects.find((p) => p.id === projectId)
            const fallback = project?.columns.find((c) => c.id !== columnId)
            return fallback ? { ...t, columnId: fallback.id, updatedAt: nowIso() } : t
          }),
        })),
      reorderColumns: (projectId, activeId, overId) =>
        set((s) => ({
          projects: s.projects.map((p) => {
            if (p.id !== projectId) return p
            const cols = [...p.columns].sort((a, b) => a.order - b.order)
            const from = cols.findIndex((c) => c.id === activeId)
            const to = cols.findIndex((c) => c.id === overId)
            if (from < 0 || to < 0 || from === to) return p
            const [item] = cols.splice(from, 1)
            cols.splice(to, 0, item)
            return touch({ ...p, columns: cols.map((c, i) => ({ ...c, order: i })) })
          }),
        })),
      addTask: (projectId, columnId) => {
        const id = uid()
        set((s) => {
          const siblings = s.tasks.filter((t) => t.columnId === columnId)
          const order = siblings.reduce((m, t) => Math.max(m, t.order), -1) + 1
          const task: Task = {
            id,
            projectId,
            columnId,
            title: 'Nueva tarea',
            description: '',
            priority: 'media',
            labelIds: [],
            dueDate: null,
            order,
            timeSpentMs: 0,
            timerStartedAt: null,
            createdAt: nowIso(),
            updatedAt: nowIso(),
          }
          return { tasks: [...s.tasks, task] }
        })
        return id
      },
      updateTask: (id, patch) =>
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: nowIso() } : t)),
        })),
      deleteTask: (id) =>
        set((s) => ({
          tasks: s.tasks.filter((t) => t.id !== id),
          subtasks: s.subtasks.filter((sub) => sub.taskId !== id),
        })),
      moveTask: (taskId, columnId, overTaskId) =>
        set((s) => {
          const moving = s.tasks.find((t) => t.id === taskId)
          if (!moving) return s
          const others = s.tasks.filter((t) => t.id !== taskId && t.columnId === columnId)
          const sorted = [...others].sort((a, b) => a.order - b.order)
          let index = sorted.length
          if (overTaskId) {
            const at = sorted.findIndex((t) => t.id === overTaskId)
            if (at >= 0) index = at
          }
          const next = { ...moving, columnId, updatedAt: nowIso() }
          sorted.splice(index, 0, next)
          const reordered = sorted.map((t, i) => ({ ...t, order: i }))
          const rest = s.tasks.filter((t) => t.columnId !== columnId && t.id !== taskId)
          return { tasks: [...rest, ...reordered] }
        }),
      toggleTimer: (taskId) =>
        set((s) => ({
          tasks: s.tasks.map((t) => {
            if (t.timerStartedAt && t.id !== taskId) {
              const extra = Date.now() - new Date(t.timerStartedAt).getTime()
              return { ...t, timeSpentMs: t.timeSpentMs + extra, timerStartedAt: null }
            }
            if (t.id !== taskId) return t
            if (t.timerStartedAt) {
              const extra = Date.now() - new Date(t.timerStartedAt).getTime()
              return { ...t, timeSpentMs: t.timeSpentMs + extra, timerStartedAt: null, updatedAt: nowIso() }
            }
            return { ...t, timerStartedAt: nowIso(), updatedAt: nowIso() }
          }),
        })),
      addSubtask: (taskId, title) =>
        set((s) => {
          const order = s.subtasks.filter((x) => x.taskId === taskId).reduce((m, x) => Math.max(m, x.order), -1) + 1
          const sub: Subtask = { id: uid(), taskId, title: title.trim() || 'Subtarea', done: false, order }
          return { subtasks: [...s.subtasks, sub] }
        }),
      toggleSubtask: (id) =>
        set((s) => ({
          subtasks: s.subtasks.map((x) => (x.id === id ? { ...x, done: !x.done } : x)),
        })),
      renameSubtask: (id, title) =>
        set((s) => ({
          subtasks: s.subtasks.map((x) => (x.id === id ? { ...x, title } : x)),
        })),
      deleteSubtask: (id) => set((s) => ({ subtasks: s.subtasks.filter((x) => x.id !== id) })),
      addLabel: (name, color) =>
        set((s) => ({ labels: [...s.labels, { id: uid(), name: name.trim() || 'Etiqueta', color }] })),
      updateLabel: (id, patch) =>
        set((s) => ({ labels: s.labels.map((l) => (l.id === id ? { ...l, ...patch } : l)) })),
      deleteLabel: (id) =>
        set((s) => ({
          labels: s.labels.filter((l) => l.id !== id),
          tasks: s.tasks.map((t) => ({ ...t, labelIds: t.labelIds.filter((x) => x !== id) })),
        })),
      setTheme: (theme) => set({ theme }),
      restore: (data) =>
        set({
          projects: data.projects,
          tasks: data.tasks,
          subtasks: data.subtasks,
          labels: data.labels,
          theme: data.theme,
        }),
}))

export type { Priority }
