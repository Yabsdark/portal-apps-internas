export function validateBoard(data) {
  const errors = [];
  if (!data || typeof data !== "object") return { ok: false, errors: ["El tablero no tiene datos."] };
  if (!Array.isArray(data.projects)) errors.push("Faltan los proyectos.");
  if (!Array.isArray(data.tasks)) errors.push("Faltan las tareas.");
  if (!Array.isArray(data.subtasks)) errors.push("Faltan las subtareas.");
  if (!Array.isArray(data.labels)) errors.push("Faltan las etiquetas.");
  if (data.theme !== "light" && data.theme !== "dark") errors.push("El tema no es válido.");
  if (errors.length) return { ok: false, errors };

  const projectIds = new Set();
  const columnIds = new Set();
  const taskIds = new Set();
  const labelIds = new Set();

  for (const project of data.projects) {
    if (!project?.id || !project.name || !Array.isArray(project.columns)) {
      errors.push("Hay un proyecto incompleto.");
      continue;
    }
    if (projectIds.has(project.id)) errors.push(`Proyecto repetido: ${project.name}`);
    projectIds.add(project.id);
    for (const column of project.columns) {
      if (!column?.id || typeof column.title !== "string") errors.push(`Columna incompleta en ${project.name}`);
      else if (columnIds.has(column.id)) errors.push(`Columna repetida en ${project.name}`);
      else columnIds.add(column.id);
    }
  }
  for (const task of data.tasks) {
    if (!task?.id || !task.title) {
      errors.push("Hay una tarea incompleta.");
      continue;
    }
    if (taskIds.has(task.id)) errors.push(`Tarea repetida: ${task.title}`);
    taskIds.add(task.id);
    if (!projectIds.has(task.projectId)) errors.push(`La tarea “${task.title}” no pertenece a un proyecto.`);
    if (!columnIds.has(task.columnId)) errors.push(`La tarea “${task.title}” no tiene columna.`);
  }
  for (const sub of data.subtasks) {
    if (!sub?.id || typeof sub.title !== "string") errors.push("Hay una subtarea incompleta.");
    else if (!taskIds.has(sub.taskId)) errors.push(`La subtarea “${sub.title}” no tiene tarea.`);
  }
  for (const label of data.labels) {
    if (!label?.id || !label.name) errors.push("Hay una etiqueta incompleta.");
    else if (labelIds.has(label.id)) errors.push(`Etiqueta repetida: ${label.name}`);
    else labelIds.add(label.id);
  }
  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      projects: data.projects,
      tasks: data.tasks,
      subtasks: data.subtasks,
      labels: data.labels,
      theme: data.theme,
    },
  };
}

export function parseBackupText(text) {
  const mark = text.indexOf("\n---\n");
  if (mark < 0) return { ok: false, errors: ["El archivo no tiene el separador del respaldo."] };
  try {
    return validateBoard(JSON.parse(text.slice(mark + 5)));
  } catch {
    return { ok: false, errors: ["El respaldo no se pudo leer."] };
  }
}
