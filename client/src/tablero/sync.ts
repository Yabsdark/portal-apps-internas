import type { BackupData } from './backup'
import { useStore } from './store'

type Shared = BackupData & { revision: number }

let revision = 0
let applying = false
let dirty = false
let saving = false
let timer = 0

function snapshot() {
  const state = useStore.getState()
  return {
    projects: state.projects,
    tasks: state.tasks,
    subtasks: state.subtasks,
    labels: state.labels,
    theme: state.theme,
    baseRevision: revision,
  }
}

function apply(data: Shared) {
  applying = true
  revision = data.revision
  useStore.getState().restore(data)
  applying = false
}

async function flush() {
  if (saving) return
  saving = true
  dirty = false
  try {
    const response = await fetch('/api/tablero/estado', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snapshot()),
    })
    const body = await response.json()
    if (response.status === 409) {
      if (!dirty) apply(body as Shared)
      return
    }
    if (response.ok) revision = body.revision
  } finally {
    saving = false
    if (dirty) schedule()
  }
}

function schedule() {
  if (applying) return
  dirty = true
  window.clearTimeout(timer)
  timer = window.setTimeout(() => void flush(), 300)
}

async function pull() {
  if (dirty || saving) return
  const response = await fetch('/api/tablero/estado', { credentials: 'include' })
  if (response.status === 404) {
    await flush()
    return
  }
  if (!response.ok) return
  const body = (await response.json()) as Shared
  if (body.revision !== revision) apply(body)
}

function backupOnLeave() {
  const body = JSON.stringify(snapshot())
  if (navigator.sendBeacon) {
    navigator.sendBeacon('/api/tablero/respaldos', new Blob([body], { type: 'application/json' }))
    return
  }
  void fetch('/api/tablero/respaldos', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  })
}

export function startSync() {
  const unsubscribe = useStore.subscribe((state, previous) => {
    if (applying) return
    if (
      state.projects === previous.projects &&
      state.tasks === previous.tasks &&
      state.subtasks === previous.subtasks &&
      state.labels === previous.labels &&
      state.theme === previous.theme
    ) {
      return
    }
    schedule()
  })
  void pull()
  const poll = window.setInterval(() => void pull(), 1500)
  window.addEventListener('pagehide', backupOnLeave)
  return () => {
    unsubscribe()
    window.clearInterval(poll)
    window.removeEventListener('pagehide', backupOnLeave)
  }
}
