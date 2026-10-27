import { useState } from 'react'
import { motion } from 'framer-motion'
import { formatDuration, taskLiveMs } from './lib'
import { useStore } from './store'
import type { Priority, Project } from './types'
import { PRIORITIES } from './types'
import { useNow } from './ProjectsView'

export function TaskDrawer({
  taskId,
  project,
  onClose,
}: {
  taskId: string
  project: Project
  onClose: () => void
}) {
  const task = useStore((s) => s.tasks.find((t) => t.id === taskId))
  const allSubtasks = useStore((s) => s.subtasks)
  const subtasks = allSubtasks.filter((x) => x.taskId === taskId).sort((a, b) => a.order - b.order)
  const labels = useStore((s) => s.labels)
  const updateTask = useStore((s) => s.updateTask)
  const deleteTask = useStore((s) => s.deleteTask)
  const toggleTimer = useStore((s) => s.toggleTimer)
  const addSubtask = useStore((s) => s.addSubtask)
  const toggleSubtask = useStore((s) => s.toggleSubtask)
  const renameSubtask = useStore((s) => s.renameSubtask)
  const deleteSubtask = useStore((s) => s.deleteSubtask)
  const [draft, setDraft] = useState('')
  const now = useNow(Boolean(task?.timerStartedAt))

  if (!task) return null
  const columns = [...project.columns].sort((a, b) => a.order - b.order)
  const field = 'mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 dark:border-stone-700 dark:bg-stone-950'

  return (
    <motion.div
      className="fixed inset-0 z-40 flex justify-end bg-stone-950/40"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.aside
        className="h-full w-full overflow-y-auto bg-[#f7f4ee] p-5 shadow-2xl sm:max-w-md dark:bg-stone-950"
        initial={{ x: 40 }}
        animate={{ x: 0 }}
        exit={{ x: 40 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <p className="text-xs tracking-[0.16em] text-stone-500 uppercase">Tarea</p>
          <button onClick={onClose}>Cerrar</button>
        </div>
        <input
          className="mt-3 w-full bg-transparent font-serif text-3xl outline-none"
          value={task.title}
          onChange={(e) => updateTask(task.id, { title: e.target.value })}
        />
        <textarea
          className={`${field} mt-3`}
          rows={4}
          placeholder="Descripción"
          value={task.description}
          onChange={(e) => updateTask(task.id, { description: e.target.value })}
        />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="text-xs text-stone-500">
            Prioridad
            <select
              className={field}
              value={task.priority}
              onChange={(e) => updateTask(task.id, { priority: e.target.value as Priority })}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="text-xs text-stone-500">
            Columna
            <select className={field} value={task.columnId} onChange={(e) => updateTask(task.id, { columnId: e.target.value })}>
              {columns.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </label>
          <label className="col-span-2 text-xs text-stone-500">
            Fecha límite
            <input
              type="date"
              className={field}
              value={task.dueDate ?? ''}
              onChange={(e) => updateTask(task.id, { dueDate: e.target.value || null })}
            />
          </label>
        </div>
        <div className="mt-4">
          <p className="text-xs text-stone-500">Etiquetas</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {labels.map((label) => {
              const on = task.labelIds.includes(label.id)
              return (
                <button
                  key={label.id}
                  className="rounded-full px-3 py-1 text-xs"
                  style={{
                    background: on ? label.color : 'transparent',
                    color: on ? '#fff' : undefined,
                    boxShadow: `inset 0 0 0 1px ${label.color}`,
                  }}
                  onClick={() =>
                    updateTask(task.id, {
                      labelIds: on ? task.labelIds.filter((id) => id !== label.id) : [...task.labelIds, label.id],
                    })
                  }
                >
                  {label.name}
                </button>
              )
            })}
          </div>
        </div>
        <div className="mt-5 rounded-2xl bg-white p-4 dark:bg-stone-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-stone-500">Tiempo</p>
              <p className="font-serif text-3xl">{formatDuration(taskLiveMs(task, now))}</p>
            </div>
            <button
              className="rounded-full bg-stone-900 px-4 py-2 text-sm text-white dark:bg-orange-500 dark:text-stone-950"
              onClick={() => toggleTimer(task.id)}
            >
              {task.timerStartedAt ? 'Pausar' : 'Iniciar'}
            </button>
          </div>
        </div>
        <div className="mt-5">
          <p className="text-xs tracking-[0.16em] text-stone-500 uppercase">Subtareas</p>
          <ul className="mt-2 space-y-2">
            {subtasks.map((sub) => (
              <li key={sub.id} className="flex items-center gap-2">
                <input type="checkbox" checked={sub.done} onChange={() => toggleSubtask(sub.id)} />
                <input
                  className={`min-w-0 flex-1 bg-transparent outline-none ${sub.done ? 'text-stone-400 line-through' : ''}`}
                  value={sub.title}
                  onChange={(e) => renameSubtask(sub.id, e.target.value)}
                />
                <button className="text-xs text-stone-400" onClick={() => deleteSubtask(sub.id)}>
                  ×
                </button>
              </li>
            ))}
          </ul>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!draft.trim()) return
              addSubtask(task.id, draft)
              setDraft('')
            }}
          >
            <input
              className={field}
              placeholder="Nueva subtarea"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button className="rounded-xl px-3 ring-1 ring-stone-300 dark:ring-stone-700" type="submit">
              Añadir
            </button>
          </form>
        </div>
        <button
          className="mt-8 text-sm text-rose-600"
          onClick={() => {
            deleteTask(task.id)
            onClose()
          }}
        >
          Borrar tarea
        </button>
      </motion.aside>
    </motion.div>
  )
}
