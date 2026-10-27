import fs from "node:fs";
import path from "node:path";
import { tableroDb } from "./db.js";
import { parseBackupText, validateBoard } from "./validate.js";

export const BACKUP_DIR = "/home/ti/Documentos/Respaldos-Tablero";
const FILE_NAME = /^respaldo-\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.txt$/;

function stamp(date = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}_${p(date.getHours())}-${p(date.getMinutes())}-${p(date.getSeconds())}`;
}

function toBackupText(data, date = new Date()) {
  const header = [
    "TABLERO",
    `fecha: ${date.toLocaleString("es-MX", { hour12: false })}`,
    `archivo: respaldo-${stamp(date)}.txt`,
    `proyectos: ${data.projects.length}`,
    `tareas: ${data.tasks.length}`,
    `subtareas: ${data.subtasks.length}`,
    `etiquetas: ${data.labels.length}`,
    `tema: ${data.theme}`,
    "---",
  ];
  return `${header.join("\n")}\n${JSON.stringify(data, null, 2)}\n`;
}

export async function readState() {
  const meta = await tableroDb.boardMeta.findUnique({ where: { id: 1 } });
  if (!meta) return null;
  const [projects, tasks, subtasks, labels, links] = await Promise.all([
    tableroDb.boardProject.findMany({ include: { columns: true } }),
    tableroDb.boardTask.findMany(),
    tableroDb.boardSubtask.findMany(),
    tableroDb.boardLabel.findMany(),
    tableroDb.boardTaskLabel.findMany(),
  ]);
  const labelsByTask = new Map();
  for (const link of links) {
    const list = labelsByTask.get(link.taskId) ?? [];
    list.push(link.labelId);
    labelsByTask.set(link.taskId, list);
  }
  return {
    revision: meta.revision,
    theme: meta.theme,
    projects: projects.map((project) => ({
      id: project.id,
      name: project.name,
      description: project.description,
      color: project.color,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
      columns: project.columns
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((column) => ({
          id: column.id,
          title: column.title,
          order: column.sortOrder,
          isDone: column.isDone,
          color: column.color,
        })),
    })),
    tasks: tasks.map((task) => ({
      id: task.id,
      projectId: task.projectId,
      columnId: task.columnId,
      title: task.title,
      description: task.description,
      priority: task.priority,
      labelIds: labelsByTask.get(task.id) ?? [],
      dueDate: task.dueDate,
      order: task.sortOrder,
      timeSpentMs: task.timeSpentMs,
      timerStartedAt: task.timerStartedAt,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    })),
    subtasks: subtasks.map((sub) => ({
      id: sub.id,
      taskId: sub.taskId,
      title: sub.title,
      done: sub.done,
      order: sub.sortOrder,
    })),
    labels: labels.map((label) => ({ id: label.id, name: label.name, color: label.color })),
  };
}

export async function writeState(data, { baseRevision, force = false } = {}) {
  const parsed = validateBoard(data);
  if (!parsed.ok) return parsed;
  const board = parsed.data;

  try {
    const saved = await tableroDb.$transaction(async (tx) => {
      const current = await tx.boardMeta.findUnique({ where: { id: 1 } });
      if (!force && current && baseRevision !== undefined && current.revision !== baseRevision) {
        const error = new Error("conflict");
        error.code = "CONFLICT";
        throw error;
      }
      const revision = current ? current.revision + 1 : 1;
      await tx.boardTaskLabel.deleteMany();
      await tx.boardSubtask.deleteMany();
      await tx.boardTask.deleteMany();
      await tx.boardColumn.deleteMany();
      await tx.boardProject.deleteMany();
      await tx.boardLabel.deleteMany();

      if (board.labels.length) {
        await tx.boardLabel.createMany({
          data: board.labels.map((label) => ({ id: label.id, name: label.name, color: label.color })),
        });
      }
      if (board.projects.length) {
        await tx.boardProject.createMany({
          data: board.projects.map((project) => ({
            id: project.id,
            name: project.name,
            description: project.description || "",
            color: project.color,
            createdAt: project.createdAt,
            updatedAt: project.updatedAt,
          })),
        });
        await tx.boardColumn.createMany({
          data: board.projects.flatMap((project) => project.columns.map((column) => ({
            id: column.id,
            projectId: project.id,
            title: column.title,
            sortOrder: column.order ?? 0,
            isDone: Boolean(column.isDone),
            color: column.color || "",
          }))),
        });
      }
      if (board.tasks.length) {
        await tx.boardTask.createMany({
          data: board.tasks.map((task) => ({
            id: task.id,
            projectId: task.projectId,
            columnId: task.columnId,
            title: task.title,
            description: task.description || "",
            priority: task.priority || "media",
            dueDate: task.dueDate || null,
            sortOrder: task.order ?? 0,
            timeSpentMs: Math.min(task.timeSpentMs || 0, 2_000_000_000),
            timerStartedAt: task.timerStartedAt || null,
            createdAt: task.createdAt,
            updatedAt: task.updatedAt,
          })),
        });
        const links = board.tasks.flatMap((task) => (task.labelIds || []).map((labelId) => ({
          taskId: task.id,
          labelId,
        })));
        if (links.length) await tx.boardTaskLabel.createMany({ data: links });
      }
      if (board.subtasks.length) {
        await tx.boardSubtask.createMany({
          data: board.subtasks.map((sub) => ({
            id: sub.id,
            taskId: sub.taskId,
            title: sub.title,
            done: Boolean(sub.done),
            sortOrder: sub.order ?? 0,
          })),
        });
      }
      await tx.boardMeta.upsert({
        where: { id: 1 },
        create: { id: 1, theme: board.theme, revision },
        update: { theme: board.theme, revision },
      });
      return revision;
    });
    return { ok: true, revision: saved, ...board };
  } catch (error) {
    if (error.code === "CONFLICT") {
      return { ok: false, conflict: true, current: await readState() };
    }
    throw error;
  }
}

export function listBackups() {
  if (!fs.existsSync(BACKUP_DIR)) return [];
  return fs.readdirSync(BACKUP_DIR)
    .filter((name) => FILE_NAME.test(name))
    .sort()
    .reverse()
    .map((name) => ({ name, fecha: name.slice("respaldo-".length, -4).replace("_", " ") }));
}

export function saveBackup(data) {
  const parsed = validateBoard(data);
  if (!parsed.ok) return parsed;
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const name = `respaldo-${stamp()}.txt`;
  fs.writeFileSync(path.join(BACKUP_DIR, name), toBackupText(parsed.data), "utf8");
  return { ok: true, name, carpeta: BACKUP_DIR };
}

export function loadBackup(name) {
  if (!FILE_NAME.test(name)) return { ok: false, errors: ["Nombre de respaldo no válido."] };
  const full = path.join(BACKUP_DIR, name);
  if (!fs.existsSync(full)) return { ok: false, errors: ["Ese respaldo no existe."] };
  return parseBackupText(fs.readFileSync(full, "utf8"));
}
