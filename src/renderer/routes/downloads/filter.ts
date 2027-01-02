import { DOWNLOADS_TABS } from '@shared/schemas/app-settings'
import type { DownloadTask } from '@shared/types/task'
import { TaskStatus, TaskType } from '@shared/types/task'
import { taskMatchesView } from '../../lib/task-views'

export { DOWNLOADS_TABS }
export type DownloadsTab = (typeof DOWNLOADS_TABS)[number]

export const isValidTab = (x: unknown): x is DownloadsTab =>
  typeof x === 'string' && (DOWNLOADS_TABS as readonly string[]).includes(x)

/** Selectable statuses in lifecycle order; `Removed` is never shown in lists. */
export const STATUS_FILTER_ORDER: readonly TaskStatus[] = [
  TaskStatus.Queued,
  TaskStatus.FetchingMetadata,
  TaskStatus.MetadataReady,
  TaskStatus.Downloading,
  TaskStatus.Finalizing,
  TaskStatus.Seeding,
  TaskStatus.Paused,
  TaskStatus.Completed,
  TaskStatus.Error,
]

const STATUS_FILTER_SET = new Set<TaskStatus>(STATUS_FILTER_ORDER)

export function allStatusesSelected(statuses: readonly TaskStatus[]): boolean {
  return STATUS_FILTER_ORDER.every((status) => statuses.includes(status))
}

/** Parse `?status=...`; absent or empty means no status filter. */
export function parseStatusParam(value: string | null): TaskStatus[] {
  if (value === null) return []
  const selected = new Set<TaskStatus>()
  for (const raw of value.split(',')) {
    const token = raw.trim()
    if (STATUS_FILTER_SET.has(token as TaskStatus)) {
      selected.add(token as TaskStatus)
    }
  }
  return STATUS_FILTER_ORDER.filter((status) => selected.has(status))
}

/** Empty selection means all statuses and stays out of the URL. */
export function serializeStatusParam(
  statuses: readonly TaskStatus[]
): string | null {
  const normalized = STATUS_FILTER_ORDER.filter((status) =>
    statuses.includes(status)
  )
  if (normalized.length === 0) return null
  return normalized.join(',')
}

export function toggleStatusFilter(
  statuses: readonly TaskStatus[],
  status: TaskStatus,
  checked: boolean
): TaskStatus[] {
  const selected = new Set(statuses)
  if (checked) selected.add(status)
  else selected.delete(status)
  return STATUS_FILTER_ORDER.filter((value) => selected.has(value))
}

export function taskMatchesTab(task: DownloadTask, tab: DownloadsTab): boolean {
  switch (tab) {
    case 'all':
      return task.status !== TaskStatus.Removed
    case 'active':
      return taskMatchesView(task, 'active')
    case 'completed':
      return task.status === TaskStatus.Completed
    case 'error':
      return task.status === TaskStatus.Error
  }
}

/** Search and protocol filters share the current status tab's scope. */
export function applyFilter(
  tasks: readonly DownloadTask[],
  tab: DownloadsTab,
  types: readonly TaskType[],
  query = '',
  statuses: readonly TaskStatus[] = []
): readonly DownloadTask[] {
  return tasks.filter((t) => {
    if (!taskMatchesTab(t, tab)) return false
    if (statuses.length > 0 && !statuses.includes(t.status)) return false
    if (!taskMatchesQuery(t, query)) return false
    if (types.length === 0) return true
    return types.includes(t.type)
  })
}

export function countTasksByStatus(
  tasks: readonly DownloadTask[]
): Record<TaskStatus, number> {
  const counts = {
    [TaskStatus.Queued]: 0,
    [TaskStatus.FetchingMetadata]: 0,
    [TaskStatus.MetadataReady]: 0,
    [TaskStatus.Downloading]: 0,
    [TaskStatus.Finalizing]: 0,
    [TaskStatus.Seeding]: 0,
    [TaskStatus.Paused]: 0,
    [TaskStatus.Completed]: 0,
    [TaskStatus.Error]: 0,
    [TaskStatus.Removed]: 0,
  } as Record<TaskStatus, number>
  for (const task of tasks) counts[task.status]++
  return counts
}

/** Menu order: highest task count first, ties keep lifecycle order. */
export function orderStatusesByCount(
  counts?: Partial<Record<TaskStatus, number>>
): TaskStatus[] {
  return [...STATUS_FILTER_ORDER].sort(
    (a, b) => (counts?.[b] ?? 0) - (counts?.[a] ?? 0)
  )
}

export function countTasksByTab(
  tasks: readonly DownloadTask[]
): Record<DownloadsTab, number> {
  const counts: Record<DownloadsTab, number> = {
    all: 0,
    active: 0,
    completed: 0,
    error: 0,
  }
  for (const t of tasks) {
    for (const tab of DOWNLOADS_TABS) {
      if (taskMatchesTab(t, tab)) counts[tab]++
    }
  }
  return counts
}

const ALL_TYPES: readonly TaskType[] = [
  TaskType.Http,
  TaskType.Ftp,
  TaskType.Bt,
  TaskType.Magnet,
  TaskType.Metalink,
]

export function countTasksByType(
  tasks: readonly DownloadTask[]
): Record<TaskType, number> {
  const counts = {
    [TaskType.Http]: 0,
    [TaskType.Ftp]: 0,
    [TaskType.Bt]: 0,
    [TaskType.Magnet]: 0,
    [TaskType.Metalink]: 0,
  } as Record<TaskType, number>
  for (const t of tasks) {
    if (t.status === TaskStatus.Removed) continue
    counts[t.type]++
  }
  return counts
}

const isTaskType = (x: string): x is TaskType =>
  (ALL_TYPES as readonly string[]).includes(x)

/** Parse `?type=http,bt` into a de-duped, validated TaskType[]. */
export function parseTypeParam(value: string | null): TaskType[] {
  if (!value) return []
  const out: TaskType[] = []
  for (const raw of value.split(',')) {
    const v = raw.trim()
    if (isTaskType(v) && !out.includes(v)) out.push(v)
  }
  return out
}

export function serializeTypeParam(types: readonly TaskType[]): string {
  return types.join(',')
}

function normalize(s: string): string {
  return s.normalize('NFC').toLowerCase()
}

/** Match task names, source URLs and categories without case sensitivity. */
export function taskMatchesQuery(task: DownloadTask, needle: string): boolean {
  const n = normalize(needle.trim())
  if (!n) return true
  const hay = [task.name, task.uris[0] ?? '', task.category ?? '']
    .map(normalize)
    .join(' ')
  return hay.includes(n)
}
