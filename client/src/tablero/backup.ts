import type { Label, Project, Subtask, Task, Theme } from './types.ts'

export interface BackupData {
  projects: Project[]
  tasks: Task[]
  subtasks: Subtask[]
  labels: Label[]
  theme: Theme
}

export function stamp(date = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}_${p(date.getHours())}-${p(date.getMinutes())}-${p(date.getSeconds())}`
}

export function toBackupText(data: BackupData, date = new Date()) {
  const fecha = date.toLocaleString('es-MX', { hour12: false })
  const header = [
    'TABLERO',
    `fecha: ${fecha}`,
    `archivo: respaldo-${stamp(date)}.txt`,
    `proyectos: ${data.projects.length}`,
    `tareas: ${data.tasks.length}`,
    `subtareas: ${data.subtasks.length}`,
    `etiquetas: ${data.labels.length}`,
    `tema: ${data.theme}`,
    '---',
  ]
  return `${header.join('\n')}\n${JSON.stringify(data, null, 2)}\n`
}

export function validateBackup(data: unknown): { ok: true; data: BackupData } | { ok: false; errors: string[] } {
  const errors: string[] = []
  if (!data || typeof data !== 'object') return { ok: false, errors: ['El respaldo no tiene datos.'] }
  const raw = data as Partial<BackupData>
  if (!Array.isArray(raw.projects)) errors.push('Faltan los proyectos.')
  if (!Array.isArray(raw.tasks)) errors.push('Faltan las tareas.')
  if (!Array.isArray(raw.subtasks)) errors.push('Faltan las subtareas.')
  if (!Array.isArray(raw.labels)) errors.push('Faltan las etiquetas.')
  if (raw.theme !== 'light' && raw.theme !== 'dark') errors.push('El tema no es válido.')
  if (errors.length) return { ok: false, errors }

  const projects = raw.projects as Project[]
  const tasks = raw.tasks as Task[]
  const subtasks = raw.subtasks as Subtask[]
  const labels = raw.labels as Label[]
  const projectIds = new Set<string>()
  const columnIds = new Set<string>()
  const taskIds = new Set<string>()
  const labelIds = new Set<string>()

  for (const project of projects) {
    if (!project?.id || !project.name || !Array.isArray(project.columns)) {
      errors.push('Hay un proyecto incompleto.')
      continue
    }
    if (projectIds.has(project.id)) errors.push(`Proyecto repetido: ${project.name}`)
    projectIds.add(project.id)
    for (const column of project.columns) {
      if (!column?.id || typeof column.title !== 'string') errors.push(`Columna incompleta en ${project.name}`)
      else if (columnIds.has(column.id)) errors.push(`Columna repetida en ${project.name}`)
      else columnIds.add(column.id)
    }
  }
  for (const task of tasks) {
    if (!task?.id || !task.title) {
      errors.push('Hay una tarea incompleta.')
      continue
    }
    if (taskIds.has(task.id)) errors.push(`Tarea repetida: ${task.title}`)
    taskIds.add(task.id)
    if (!projectIds.has(task.projectId)) errors.push(`La tarea “${task.title}” no pertenece a un proyecto.`)
    if (!columnIds.has(task.columnId)) errors.push(`La tarea “${task.title}” no tiene columna.`)
  }
  for (const sub of subtasks) {
    if (!sub?.id || typeof sub.title !== 'string') errors.push('Hay una subtarea incompleta.')
    else if (!taskIds.has(sub.taskId)) errors.push(`La subtarea “${sub.title}” no tiene tarea.`)
  }
  for (const label of labels) {
    if (!label?.id || !label.name) errors.push('Hay una etiqueta incompleta.')
    else if (labelIds.has(label.id)) errors.push(`Etiqueta repetida: ${label.name}`)
    else labelIds.add(label.id)
  }
  if (errors.length) return { ok: false, errors }
  return { ok: true, data: { projects, tasks, subtasks, labels, theme: raw.theme as Theme } }
}

export function parseBackupText(text: string) {
  const mark = text.indexOf('\n---\n')
  if (mark < 0) return { ok: false as const, errors: ['El archivo no tiene el separador del respaldo.'] }
  try {
    return validateBackup(JSON.parse(text.slice(mark + 5)))
  } catch {
    return { ok: false as const, errors: ['El respaldo no se pudo leer.'] }
  }
}
