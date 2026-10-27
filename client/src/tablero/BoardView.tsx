import { useState, type ReactNode } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { SortableContext, useSortable, horizontalListSortingStrategy, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { AnimatePresence, motion } from 'framer-motion'
import { columnColor, formatDuration, isOverdue, taskIsDone, taskLiveMs } from './lib'
import { useStore } from './store'
import type { Filters, Task } from './types'
import { emptyFilters, PROJECT_COLORS } from './types'
import { GanttView } from './GanttView'
import { useNow } from './ProjectsView'

const collisionDetection: CollisionDetection = (args) => {
  const hits = pointerWithin(args)
  return hits.length > 0 ? hits : closestCorners(args)
}

function columnFromOver(overId: string, overType: string | undefined, tasks: Task[]) {
  const id = overId.replace(/^drop-/, '')
  if (overType === 'column' || overId.startsWith('drop-')) return id
  if (overType === 'task') return tasks.find((task) => task.id === id)?.columnId ?? null
  return null
}
import { TaskDrawer } from './TaskDrawer'

export function BoardView({
  projectId,
  onBack,
  filtersOpen,
  onToggleFilters,
}: {
  projectId: string
  onBack: () => void
  filtersOpen: boolean
  onToggleFilters: () => void
}) {
  const project = useStore((s) => s.projects.find((p) => p.id === projectId))
  const tasks = useStore((s) => s.tasks)
  const subtasks = useStore((s) => s.subtasks)
  const labels = useStore((s) => s.labels)
  const addColumn = useStore((s) => s.addColumn)
  const renameColumn = useStore((s) => s.renameColumn)
  const setColumnColor = useStore((s) => s.setColumnColor)
  const deleteColumn = useStore((s) => s.deleteColumn)
  const reorderColumns = useStore((s) => s.reorderColumns)
  const addTask = useStore((s) => s.addTask)
  const moveTask = useStore((s) => s.moveTask)
  const [filters, setFilters] = useState<Filters>(emptyFilters)
  const [openTask, setOpenTask] = useState<string | null>(null)
  const [mode, setMode] = useState<'kanban' | 'gantt'>('kanban')
  const [activeId, setActiveId] = useState<string | null>(null)
  const timerOn = tasks.some((t) => t.timerStartedAt)
  const now = useNow(timerOn)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  if (!project) {
    return (
      <div className="p-8">
        <button onClick={onBack}>Volver</button>
        <p className="mt-4">Ese proyecto ya no está.</p>
      </div>
    )
  }

  const columns = [...project.columns].sort((a, b) => a.order - b.order)
  const visible = (task: Task) => {
    if (filters.columnId !== 'todas' && task.columnId !== filters.columnId) return false
    if (filters.priority !== 'todas' && task.priority !== filters.priority) return false
    if (filters.labelId !== 'todas' && !task.labelIds.includes(filters.labelId)) return false
    if (filters.overdueOnly && !isOverdue(task.dueDate, taskIsDone(task, project, subtasks))) return false
    const q = filters.query.trim().toLowerCase()
    if (!q) return true
    return task.title.toLowerCase().includes(q) || task.description.toLowerCase().includes(q)
  }

  const onDragStart = (event: DragStartEvent) => setActiveId(String(event.active.id))
  const placeTask = (event: DragOverEvent | DragEndEvent) => {
    const { active, over } = event
    if (!over || active.data.current?.type !== 'task') return
    const overType = over.data.current?.type as string | undefined
    const columnId = columnFromOver(String(over.id), overType, tasks)
    if (!columnId) return
    const moving = tasks.find((task) => task.id === String(active.id))
    const overTaskId = overType === 'task' && String(over.id) !== String(active.id) ? String(over.id) : null
    if (moving?.columnId === columnId && !overTaskId) return
    moveTask(String(active.id), columnId, overTaskId)
  }
  const onDragEnd = (event: DragEndEvent) => {
    setActiveId(null)
    const { active, over } = event
    if (!over) return
    const activeType = active.data.current?.type as string | undefined
    const overType = over.data.current?.type as string | undefined
    if (activeType === 'column' && overType === 'column') {
      reorderColumns(project.id, String(active.id), String(over.id))
      return
    }
    placeTask(event)
  }

  const activeTask = tasks.find((t) => t.id === activeId)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-3 px-4 py-4 sm:px-6">
        <button className="rounded-full px-3 py-1 text-sm ring-1 ring-stone-300 dark:ring-stone-700" onClick={onBack}>
          Proyectos
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-serif text-3xl">{project.name}</h1>
          <p className="truncate text-sm text-stone-500">{project.description}</p>
        </div>
        <div className="flex rounded-full p-1 ring-1 ring-stone-300 dark:ring-stone-700">
          <button className={`rounded-full px-3 py-1 text-sm ${mode === 'kanban' ? 'bg-stone-900 text-white dark:bg-orange-500 dark:text-stone-950' : ''}`} onClick={() => setMode('kanban')}>
            Kanban
          </button>
          <button className={`rounded-full px-3 py-1 text-sm ${mode === 'gantt' ? 'bg-stone-900 text-white dark:bg-orange-500 dark:text-stone-950' : ''}`} onClick={() => setMode('gantt')}>
            Gantt
          </button>
        </div>
        <button className="rounded-full px-3 py-1 text-sm ring-1 ring-stone-300 lg:hidden dark:ring-stone-700" onClick={onToggleFilters}>
          Filtros
        </button>
      </header>
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-64 shrink-0 overflow-y-auto border-r border-stone-200 px-4 pb-6 lg:block dark:border-stone-800">
          <FiltersPanel projectColumns={columns} labels={labels} filters={filters} setFilters={setFilters} />
        </aside>
        {mode === 'gantt' ? (
          <GanttView
            tasks={tasks.filter((task) => task.projectId === project.id && visible(task))}
            columns={columns}
            onOpen={setOpenTask}
            onShowKanban={() => setMode('kanban')}
          />
        ) : (
        <div className="min-w-0 flex-1 overflow-x-auto px-4 pb-6">
          <DndContext sensors={sensors} collisionDetection={collisionDetection} onDragStart={onDragStart} onDragOver={placeTask} onDragEnd={onDragEnd}>
            <SortableContext items={columns.map((c) => c.id)} strategy={horizontalListSortingStrategy}>
              <div className="flex h-full min-h-[60vh] gap-3">
                {columns.map((column) => {
                  const inColumn = tasks.filter((t) => t.projectId === project.id && t.columnId === column.id)
                  const columnTasks = inColumn.filter(visible).sort((a, b) => a.order - b.order)
                  return (
                    <ColumnCard
                      key={column.id}
                      column={column}
                      canDelete={columns.length > 1}
                      tasks={columnTasks}
                      hiddenByFilter={inColumn.length > 0 && columnTasks.length === 0}
                      subtasks={subtasks}
                      labels={labels}
                      now={now}
                      onRename={(title) => renameColumn(project.id, column.id, title)}
                      onColor={(color) => setColumnColor(project.id, column.id, color)}
                      onDelete={() => deleteColumn(project.id, column.id)}
                      onAdd={() => setOpenTask(addTask(project.id, column.id))}
                      onClearFilters={() => setFilters(emptyFilters)}
                      onOpen={setOpenTask}
                    />
                  )
                })}
                <button
                  className="h-fit shrink-0 rounded-2xl px-4 py-3 text-sm ring-1 ring-dashed ring-stone-300 dark:ring-stone-700"
                  onClick={() => addColumn(project.id)}
                >
                  + Columna
                </button>
              </div>
            </SortableContext>
            <DragOverlay>
              {activeTask ? (
                <div className="w-72 rounded-2xl bg-white p-3 shadow-xl dark:bg-stone-800">{activeTask.title}</div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </div>
        )}
      </div>
      <AnimatePresence>
        {filtersOpen && (
          <motion.div
            className="fixed inset-0 z-30 bg-stone-950/40 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onToggleFilters}
          >
            <motion.aside
              className="absolute inset-y-0 left-0 w-[min(100%,20rem)] overflow-y-auto bg-[#f7f4ee] p-4 dark:bg-stone-950"
              initial={{ x: -24 }}
              animate={{ x: 0 }}
              exit={{ x: -24 }}
              onClick={(e) => e.stopPropagation()}
            >
              <FiltersPanel projectColumns={columns} labels={labels} filters={filters} setFilters={setFilters} />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {openTask && <TaskDrawer taskId={openTask} project={project} onClose={() => setOpenTask(null)} />}
      </AnimatePresence>
    </div>
  )
}

function FiltersPanel({
  projectColumns,
  labels,
  filters,
  setFilters,
}: {
  projectColumns: { id: string; title: string }[]
  labels: { id: string; name: string }[]
  filters: Filters
  setFilters: (f: Filters) => void
}) {
  const field = 'mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900'
  return (
    <div>
      <p className="text-xs tracking-[0.16em] text-stone-500 uppercase">Filtros</p>
      <label className="mt-3 block text-xs text-stone-500">
        Buscar
        <input className={field} value={filters.query} onChange={(e) => setFilters({ ...filters, query: e.target.value })} />
      </label>
      <label className="mt-3 block text-xs text-stone-500">
        Prioridad
        <select className={field} value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value as Filters['priority'] })}>
          <option value="todas">Todas</option>
          <option value="baja">Baja</option>
          <option value="media">Media</option>
          <option value="alta">Alta</option>
          <option value="urgente">Urgente</option>
        </select>
      </label>
      <label className="mt-3 block text-xs text-stone-500">
        Etiqueta
        <select className={field} value={filters.labelId} onChange={(e) => setFilters({ ...filters, labelId: e.target.value })}>
          <option value="todas">Todas</option>
          {labels.map((l) => (
            <option key={l.id} value={l.id}>{l.name}</option>
          ))}
        </select>
      </label>
      <label className="mt-3 block text-xs text-stone-500">
        Columna
        <select className={field} value={filters.columnId} onChange={(e) => setFilters({ ...filters, columnId: e.target.value })}>
          <option value="todas">Todas</option>
          {projectColumns.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>
      </label>
      <label className="mt-4 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={filters.overdueOnly} onChange={(e) => setFilters({ ...filters, overdueOnly: e.target.checked })} />
        Solo vencidas
      </label>
      <button className="mt-4 text-xs text-stone-500 underline" onClick={() => setFilters(emptyFilters)}>
        Limpiar
      </button>
    </div>
  )
}

function ColumnCard({
  column,
  canDelete,
  tasks,
  hiddenByFilter,
  subtasks,
  labels,
  now,
  onRename,
  onColor,
  onDelete,
  onAdd,
  onClearFilters,
  onOpen,
}: {
  column: { id: string; title: string; isDone: boolean; color?: string }
  canDelete: boolean
  tasks: Task[]
  hiddenByFilter: boolean
  subtasks: ReturnType<typeof useStore.getState>['subtasks']
  labels: ReturnType<typeof useStore.getState>['labels']
  now: number
  onRename: (title: string) => void
  onColor: (color: string) => void
  onDelete: () => void
  onAdd: () => void
  onClearFilters: () => void
  onOpen: (id: string) => void
}) {
  const { setNodeRef, attributes, listeners, transform, transition } = useSortable({
    id: column.id,
    data: { type: 'column' },
  })
  const accent = columnColor(column)
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    background: `color-mix(in srgb, ${accent} 7%, var(--column-surface))`,
    boxShadow: `inset 0 3px 0 ${accent}`,
  }
  return (
    <section
      ref={setNodeRef}
      style={style}
      className="flex h-full w-72 shrink-0 flex-col rounded-3xl p-3 ring-1 ring-stone-200/80 dark:ring-stone-800"
    >
      <div className="mb-2 flex items-center gap-2">
        <button className="cursor-grab text-stone-400" {...attributes} {...listeners} aria-label="Mover columna">
          ::
        </button>
        <input
          className="min-w-0 flex-1 bg-transparent font-medium outline-none"
          value={column.title}
          onChange={(e) => onRename(e.target.value)}
        />
        {column.isDone && <span className="text-[10px] tracking-wide text-stone-400 uppercase">cierre</span>}
        {canDelete && (
          <button className="text-xs text-stone-400" onClick={onDelete} aria-label="Quitar columna">
            ×
          </button>
        )}
      </div>
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Color de la columna">
        {PROJECT_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            aria-label={`Usar color ${color}`}
            className="h-3.5 w-3.5 rounded-full ring-offset-2 ring-offset-transparent"
            style={{
              background: color,
              boxShadow: accent === color ? `0 0 0 2px var(--column-surface), 0 0 0 3px ${color}` : undefined,
            }}
            onClick={() => onColor(color)}
          />
        ))}
      </div>
      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <DropZone id={column.id}>
          <div className="flex min-h-24 flex-1 flex-col gap-2">
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} subtasks={subtasks} labels={labels} now={now} onOpen={() => onOpen(task.id)} />
            ))}
            {tasks.length === 0 && hiddenByFilter ? (
              <button type="button" className="rounded-2xl border border-dashed border-stone-300 px-3 py-6 text-left text-sm text-stone-500 dark:border-stone-700" onClick={onClearFilters}>
                Nada con este filtro. Quitar filtros.
              </button>
            ) : null}
            {tasks.length === 0 && !hiddenByFilter ? (
              <button type="button" className="rounded-2xl border border-dashed border-stone-300 px-3 py-6 text-left text-sm text-stone-500 dark:border-stone-700" onClick={onAdd}>
                Sin tareas. Agregar una.
              </button>
            ) : null}
          </div>
        </DropZone>
      </SortableContext>
      <button className="mt-2 text-left text-sm text-stone-500" onClick={onAdd}>
        + Tarea
      </button>
    </section>
  )
}

function DropZone({ id, children }: { id: string; children: ReactNode }) {
  const { setNodeRef } = useDroppable({ id: `drop-${id}`, data: { type: 'column' } })
  return (
    <div ref={setNodeRef} className="min-h-48 flex-1">
      {children}
    </div>
  )
}

function TaskCard({
  task,
  subtasks,
  labels,
  now,
  onOpen,
}: {
  task: Task
  subtasks: { id: string; taskId: string; done: boolean }[]
  labels: { id: string; name: string; color: string }[]
  now: number
  onOpen: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task', columnId: task.columnId },
  })
  const mine = subtasks.filter((s) => s.taskId === task.id)
  const done = mine.filter((s) => s.done).length
  const late = isOverdue(task.dueDate, false)
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }
  return (
    <motion.button
      layout
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onOpen}
      className="rounded-2xl bg-[#f7f4ee] p-3 text-left shadow-sm dark:bg-stone-950"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-medium">{task.title}</span>
        <span className="shrink-0 text-[10px] tracking-wide uppercase text-stone-500">{task.priority}</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {task.labelIds.map((id) => {
          const label = labels.find((l) => l.id === id)
          if (!label) return null
          return (
            <span key={id} className="rounded-full px-2 py-0.5 text-[10px] text-white" style={{ background: label.color }}>
              {label.name}
            </span>
          )
        })}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-stone-500">
        <span>{mine.length ? `${done}/${mine.length} subtareas` : 'sin subtareas'}</span>
        <span>{task.timerStartedAt ? '● ' : ''}{formatDuration(taskLiveMs(task, now))}</span>
      </div>
      {task.dueDate && <p className={`mt-1 text-[11px] ${late ? 'text-rose-600' : 'text-stone-500'}`}>vence {task.dueDate}</p>}
    </motion.button>
  )
}
