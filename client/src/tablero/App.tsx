import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { parseBackupText, type BackupData } from './backup'
import { BoardView } from './BoardView'
import { taskLiveMs } from './lib'
import { ProjectsView } from './ProjectsView'
import { useStore } from './store'
import { PROJECT_COLORS } from './types'

import { startSync } from './sync'

export default function TableroApp() {
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)
  const labels = useStore((s) => s.labels)
  const addLabel = useStore((s) => s.addLabel)
  const updateLabel = useStore((s) => s.updateLabel)
  const deleteLabel = useStore((s) => s.deleteLabel)
  const [projectId, setProjectId] = useState<string | null>(null)
  const [menu, setMenu] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [labelName, setLabelName] = useState('')

  useEffect(() => startSync(), [])

  return (
    <div className={`tablero-root flex h-full min-h-0 bg-[#f3efe6] text-stone-900 dark:bg-[#12110f] dark:text-stone-100 ${theme === 'dark' ? 'dark' : ''}`}>
      <aside className="hidden w-60 shrink-0 flex-col border-r border-stone-200 p-4 md:flex dark:border-stone-800">
        <Brand />
        <SidebarBody
          labels={labels}
          labelName={labelName}
          setLabelName={setLabelName}
          addLabel={addLabel}
          updateLabel={updateLabel}
          deleteLabel={deleteLabel}
          onHome={() => setProjectId(null)}
        />
        <BackupPanel />
        <ThemeButton theme={theme} setTheme={setTheme} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-4 py-3 md:hidden">
          <button className="rounded-full px-3 py-1 text-sm ring-1 ring-stone-300 dark:ring-stone-700" onClick={() => setMenu(true)}>
            Menú
          </button>
          <Brand />
          <button
            className="rounded-full px-3 py-1 text-sm ring-1 ring-stone-300 dark:ring-stone-700"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? 'Claro' : 'Oscuro'}
          </button>
        </div>
        <main className="min-h-0 flex-1">
          <AnimatePresence mode="wait">
            {projectId ? (
              <motion.div key={projectId} className="h-full" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
                <BoardView
                  projectId={projectId}
                  onBack={() => setProjectId(null)}
                  filtersOpen={filtersOpen}
                  onToggleFilters={() => setFiltersOpen((v) => !v)}
                />
              </motion.div>
            ) : (
              <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <ProjectsView onOpen={setProjectId} />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
      <AnimatePresence>
        {menu && (
          <motion.div className="fixed inset-0 z-40 bg-stone-950/40 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenu(false)}>
            <motion.aside
              className="flex h-full w-[min(100%,18rem)] flex-col bg-[#f7f4ee] p-4 dark:bg-stone-950"
              initial={{ x: -20 }}
              animate={{ x: 0 }}
              exit={{ x: -20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <SidebarBody
                labels={labels}
                labelName={labelName}
                setLabelName={setLabelName}
                addLabel={addLabel}
                updateLabel={updateLabel}
                deleteLabel={deleteLabel}
                onHome={() => {
                  setProjectId(null)
                  setMenu(false)
                }}
              />
              <BackupPanel />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Brand() {
  return <p className="font-serif text-2xl">Tablero</p>
}

function snapshot(): BackupData {
  const { projects, tasks, subtasks, labels, theme } = useStore.getState()
  return {
    projects,
    labels,
    subtasks,
    theme,
    tasks: tasks.map((task) =>
      task.timerStartedAt ? { ...task, timeSpentMs: taskLiveMs(task), timerStartedAt: null } : task,
    ),
  }
}

function BackupPanel() {
  const restore = useStore((s) => s.restore)
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [files, setFiles] = useState<{ name: string; fecha: string }[]>([])

  async function save() {
    setNote('')
    const response = await fetch('/api/tablero/respaldos', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snapshot()),
    })
    const body = await response.json()
    if (!response.ok) {
      setNote((body.errors ?? ['No se pudo guardar.']).join(' '))
      return
    }
    setNote(`Guardado: ${body.name}`)
  }

  async function showList() {
    setNote('')
    const response = await fetch('/api/tablero/respaldos', { credentials: 'include' })
    const body = await response.json()
    setFiles(body.files ?? [])
    setOpen(true)
  }

  async function load(name: string) {
    const response = await fetch(`/api/tablero/respaldos/${encodeURIComponent(name)}`, { credentials: 'include' })
    const body = await response.json()
    if (!response.ok || !body.ok) {
      setNote((body.errors ?? ['No se pudo cargar.']).join(' '))
      return
    }
    const checked = parseBackupText(`\n---\n${JSON.stringify(body.data)}`)
    if (!checked.ok) {
      setNote(checked.errors.join(' '))
      return
    }
    restore(checked.data)
    setOpen(false)
    setNote(`Cargado: ${name}`)
  }

  return (
    <div className="mt-4">
      <p className="text-xs tracking-[0.16em] text-stone-500 uppercase">Respaldos</p>
      <div className="mt-2 flex flex-col gap-2">
        <button className="rounded-full px-3 py-2 text-left text-sm ring-1 ring-stone-300 dark:ring-stone-700" onClick={save}>
          Hacer respaldo
        </button>
        <button className="rounded-full px-3 py-2 text-left text-sm ring-1 ring-stone-300 dark:ring-stone-700" onClick={showList}>
          Cargar respaldo
        </button>
      </div>
      {note && <p className="mt-2 text-xs text-stone-500">{note}</p>}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-center bg-stone-950/40 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          >
            <motion.div
              className="max-h-[70vh] w-full max-w-md overflow-y-auto rounded-3xl bg-[#f7f4ee] p-5 dark:bg-stone-900"
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 12, opacity: 0 }}
              onClick={(event) => event.stopPropagation()}
            >
              <h3 className="font-serif text-2xl">Cargar respaldo</h3>
              <p className="mt-1 text-sm text-stone-500">Documentos/Respaldos-Tablero</p>
              <ul className="mt-4 space-y-2">
                {files.map((file) => (
                  <li key={file.name}>
                    <button className="w-full rounded-2xl px-3 py-2 text-left text-sm ring-1 ring-stone-200 dark:ring-stone-700" onClick={() => load(file.name)}>
                      {file.fecha}
                    </button>
                  </li>
                ))}
                {files.length === 0 && (
                  <li>
                    <button
                      type="button"
                      className="w-full rounded-2xl px-3 py-2 text-left text-sm ring-1 ring-stone-200 dark:ring-stone-700"
                      onClick={() => {
                        setOpen(false)
                        void save()
                      }}
                    >
                      Todavía no hay respaldos. Hacer el primero.
                    </button>
                  </li>
                )}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function ThemeButton({ theme, setTheme }: { theme: 'light' | 'dark'; setTheme: (t: 'light' | 'dark') => void }) {
  return (
    <button
      className="mt-3 rounded-full px-3 py-2 text-sm ring-1 ring-stone-300 dark:ring-stone-700"
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
    >
      Tema {theme === 'dark' ? 'oscuro' : 'claro'}
    </button>
  )
}

function SidebarBody({
  labels,
  labelName,
  setLabelName,
  addLabel,
  updateLabel,
  deleteLabel,
  onHome,
}: {
  labels: { id: string; name: string; color: string }[]
  labelName: string
  setLabelName: (v: string) => void
  addLabel: (name: string, color: string) => void
  updateLabel: (id: string, patch: { name?: string; color?: string }) => void
  deleteLabel: (id: string) => void
  onHome: () => void
}) {
  return (
    <div className="mt-6 flex min-h-0 flex-1 flex-col">
      <button className="text-left text-sm" onClick={onHome}>
        Todos los proyectos
      </button>
      <p className="mt-8 text-xs tracking-[0.16em] text-stone-500 uppercase">Etiquetas</p>
      <ul className="mt-3 space-y-2 overflow-y-auto">
        {labels.map((label) => (
          <li key={label.id} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ background: label.color }} />
            <input
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              value={label.name}
              onChange={(e) => updateLabel(label.id, { name: e.target.value })}
            />
            <button className="text-xs text-stone-400" onClick={() => deleteLabel(label.id)}>
              ×
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!labelName.trim()) return
          addLabel(labelName, PROJECT_COLORS[labels.length % PROJECT_COLORS.length])
          setLabelName('')
        }}
      >
        <input
          className="w-full rounded-xl border border-stone-200 bg-white px-2 py-1 text-sm dark:border-stone-700 dark:bg-stone-900"
          placeholder="Nueva etiqueta"
          value={labelName}
          onChange={(e) => setLabelName(e.target.value)}
        />
        <button className="rounded-xl px-3 text-sm ring-1 ring-stone-300 dark:ring-stone-700" type="submit">
          Agregar
        </button>
      </form>
    </div>
  )
}
