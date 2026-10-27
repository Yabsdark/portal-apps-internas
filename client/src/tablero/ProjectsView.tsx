import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { formatDuration, isOverdue, projectStats } from './lib'
import { useStore } from './store'
import { PROJECT_COLORS } from './types'

export function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [active])
  return now
}

export function ProjectsView({ onOpen }: { onOpen: (id: string) => void }) {
  const projects = useStore((s) => s.projects)
  const tasks = useStore((s) => s.tasks)
  const subtasks = useStore((s) => s.subtasks)
  const addProject = useStore((s) => s.addProject)
  const updateProject = useStore((s) => s.updateProject)
  const deleteProject = useStore((s) => s.deleteProject)
  const timerOn = tasks.some((t) => t.timerStartedAt)
  const now = useNow(timerOn)
  const [editing, setEditing] = useState<string | 'new' | null>(null)

  const current = editing && editing !== 'new' ? projects.find((p) => p.id === editing) : null

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.18em] text-stone-500 uppercase">Proyectos</p>
          <h1 className="font-serif text-4xl text-stone-900 dark:text-stone-100">Cómo van</h1>
        </div>
        <button
          className="rounded-full bg-stone-900 px-4 py-2 text-sm text-stone-50 dark:bg-orange-500 dark:text-stone-950"
          onClick={() => setEditing('new')}
        >
          Nuevo proyecto
        </button>
      </div>
      <motion.div layout className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence>
          {projects.map((project) => {
            const stats = projectStats(project, tasks, subtasks, now)
            const overdue = tasks.some(
              (t) => t.projectId === project.id && isOverdue(t.dueDate, false),
            )
            return (
              <motion.article
                layout
                key={project.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-stone-200 dark:bg-stone-900 dark:ring-stone-800"
              >
                <button className="block w-full text-left" onClick={() => onOpen(project.id)}>
                  <div className="h-2" style={{ background: project.color }} />
                  <div className="p-5">
                    <h2 className="font-serif text-2xl">{project.name}</h2>
                    <p className="mt-1 line-clamp-2 min-h-10 text-sm text-stone-500">{project.description || 'Sin descripción'}</p>
                    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: project.color }}
                        initial={false}
                        animate={{ width: `${stats.progress}%` }}
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-500">
                      <span>{stats.progress}% hecho</span>
                      <span>{stats.taskCount} tareas</span>
                      <span>{formatDuration(stats.timeMs)}</span>
                      {stats.nearestDue && <span>vence {stats.nearestDue}</span>}
                      {overdue && <span className="text-rose-600">hay vencidas</span>}
                    </div>
                  </div>
                </button>
                <div className="flex gap-2 px-5 pb-4">
                  <button className="text-xs text-stone-500 underline" onClick={() => setEditing(project.id)}>
                    Editar
                  </button>
                  <button
                    className="text-xs text-rose-600"
                    onClick={() => {
                      if (confirm(`¿Borrar “${project.name}”?`)) deleteProject(project.id)
                    }}
                  >
                    Borrar
                  </button>
                </div>
              </motion.article>
            )
          })}
        </AnimatePresence>
      </motion.div>
      {projects.length === 0 && (
        <button
          type="button"
          className="mt-10 w-full rounded-3xl border border-dashed border-stone-300 px-6 py-16 text-stone-500 dark:border-stone-700"
          onClick={() => setEditing('new')}
        >
          Todavía no hay proyectos. Crea el primero.
        </button>
      )}
      <AnimatePresence>
        {editing && (
          <ProjectDialog
            key="dialog"
            initial={
              current
                ? { name: current.name, description: current.description, color: current.color }
                : { name: '', description: '', color: PROJECT_COLORS[0] }
            }
            title={editing === 'new' ? 'Nuevo proyecto' : 'Editar proyecto'}
            onClose={() => setEditing(null)}
            onSave={(value) => {
              if (editing === 'new') {
                const id = addProject(value)
                setEditing(null)
                onOpen(id)
              } else {
                updateProject(editing, value)
                setEditing(null)
              }
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function ProjectDialog({
  initial,
  title,
  onClose,
  onSave,
}: {
  initial: { name: string; description: string; color: string }
  title: string
  onClose: () => void
  onSave: (value: { name: string; description: string; color: string }) => void
}) {
  const [name, setName] = useState(initial.name)
  const [description, setDescription] = useState(initial.description)
  const [color, setColor] = useState(initial.color)
  const [aviso, setAviso] = useState('')
  return (
    <motion.div
      className="fixed inset-0 z-40 grid place-items-end bg-stone-950/40 p-0 sm:place-items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.form
        className="w-full max-w-md rounded-t-3xl bg-[#f7f4ee] p-5 shadow-xl sm:rounded-3xl dark:bg-stone-900"
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 24, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) {
            setAviso('Escribe un nombre.')
            return
          }
          onSave({ name: name.trim(), description, color })
        }}
      >
        <h3 className="font-serif text-2xl">{title}</h3>
        <label className="mt-4 block text-xs text-stone-500">
          Nombre
          <input
            autoFocus
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 dark:border-stone-700 dark:bg-stone-950"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (aviso) setAviso('')
            }}
          />
        </label>
        {aviso ? <p className="mt-2 text-sm text-rose-600">{aviso}</p> : null}
        <label className="mt-3 block text-xs text-stone-500">
          Descripción
          <textarea
            className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 dark:border-stone-700 dark:bg-stone-950"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          {PROJECT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className="h-7 w-7 rounded-full ring-2 ring-offset-2 ring-offset-[#f7f4ee] dark:ring-offset-stone-900"
              style={{ background: c, boxShadow: color === c ? `0 0 0 2px ${c}` : undefined }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="px-3 py-2 text-sm" onClick={onClose}>
            Cancelar
          </button>
          <button className="rounded-full bg-stone-900 px-4 py-2 text-sm text-white dark:bg-orange-500 dark:text-stone-950" type="submit">
            Guardar
          </button>
        </div>
      </motion.form>
    </motion.div>
  )
}
