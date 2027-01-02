import type { DownloadTask } from '@shared/types/task'
import { TaskStatus, TaskType } from '@shared/types/task'
import { makeDownloadTask } from '@test-utils/task'
import { describe, expect, it } from 'vitest'
import {
  allStatusesSelected,
  applyFilter,
  countTasksByStatus,
  countTasksByTab,
  countTasksByType,
  DOWNLOADS_TABS,
  isValidTab,
  orderStatusesByCount,
  parseStatusParam,
  parseTypeParam,
  STATUS_FILTER_ORDER,
  serializeStatusParam,
  serializeTypeParam,
  taskMatchesQuery,
  taskMatchesTab,
  toggleStatusFilter,
} from './filter'

function fake(overrides: Partial<DownloadTask> = {}): DownloadTask {
  return makeDownloadTask({
    id: 't',
    engineTaskId: 'g',
    name: 'demo.iso',
    progress: 0.5,
    totalBytes: 1000,
    downloadedBytes: 500,
    saveDir: '/tmp',
    uris: ['https://example.com/demo.iso'],
    fileCount: 1,
    filename: 'demo.iso',
    sizeWhenDone: 1000,
    diskPath: '/tmp/demo.iso',
    finalPath: '/tmp/demo.iso',
    finalName: 'demo.iso',
    ...overrides,
  })
}

describe('isValidTab', () => {
  it('accepts the four known tabs', () => {
    for (const t of DOWNLOADS_TABS) expect(isValidTab(t)).toBe(true)
  })
  it.each(['', 'nope', undefined, null, 42])('rejects %j', (v) => {
    expect(isValidTab(v)).toBe(false)
  })
})

describe('taskMatchesTab', () => {
  it('all excludes Removed', () => {
    expect(taskMatchesTab(fake({ status: TaskStatus.Removed }), 'all')).toBe(
      false
    )
    expect(taskMatchesTab(fake({ status: TaskStatus.Completed }), 'all')).toBe(
      true
    )
  })
  it('active matches the shared task-view policy', () => {
    expect(taskMatchesTab(fake({ status: TaskStatus.Paused }), 'active')).toBe(
      true
    )
    expect(taskMatchesTab(fake({ status: TaskStatus.Seeding }), 'active')).toBe(
      true
    )
    expect(
      taskMatchesTab(fake({ status: TaskStatus.MetadataReady }), 'active')
    ).toBe(true)
    expect(
      taskMatchesTab(fake({ status: TaskStatus.Completed }), 'active')
    ).toBe(false)
    expect(taskMatchesTab(fake({ status: TaskStatus.Error }), 'active')).toBe(
      false
    )
  })
})

describe('applyFilter (tab + types)', () => {
  const tasks = [
    fake({ id: 'a', type: TaskType.Http, status: TaskStatus.Downloading }),
    fake({ id: 'b', type: TaskType.Magnet, status: TaskStatus.Paused }),
    fake({ id: 'c', type: TaskType.Bt, status: TaskStatus.Completed }),
  ]
  it('empty types = all types pass (tab still applies)', () => {
    expect(applyFilter(tasks, 'active', []).map((t) => t.id)).toEqual([
      'a',
      'b',
    ])
  })
  it('single type narrows', () => {
    expect(
      applyFilter(tasks, 'all', [TaskType.Magnet]).map((t) => t.id)
    ).toEqual(['b'])
  })
  it('multiple types are OR-combined', () => {
    expect(
      applyFilter(tasks, 'all', [TaskType.Http, TaskType.Bt]).map((t) => t.id)
    ).toEqual(['a', 'c'])
  })
  it('type AND tab', () => {
    expect(
      applyFilter(tasks, 'active', [TaskType.Bt]).map((t) => t.id)
    ).toEqual([])
  })
})

describe('countTasksByTab', () => {
  it('uses Motrix task statuses for all footer and title counts', () => {
    expect(
      countTasksByTab([
        fake({ id: 'paused', status: TaskStatus.Paused }),
        fake({ id: 'completed', status: TaskStatus.Completed }),
        fake({ id: 'error', status: TaskStatus.Error }),
        fake({ id: 'removed', status: TaskStatus.Removed }),
      ])
    ).toEqual({ all: 3, active: 1, completed: 1, error: 1 })
  })
})

describe('countTasksByType', () => {
  it('counts per type ignoring Removed', () => {
    const counts = countTasksByType([
      fake({ type: TaskType.Http }),
      fake({ type: TaskType.Http }),
      fake({ type: TaskType.Bt }),
      fake({ type: TaskType.Metalink }),
      fake({ type: TaskType.Http, status: TaskStatus.Removed }),
    ])
    expect(counts[TaskType.Http]).toBe(2)
    expect(counts[TaskType.Bt]).toBe(1)
    expect(counts[TaskType.Metalink]).toBe(1)
    expect(counts[TaskType.Ftp]).toBe(0)
  })
})

describe('parse/serialize type param', () => {
  it('parses a comma list, dropping unknowns and dupes', () => {
    expect(parseTypeParam('http,bt,nope,http')).toEqual([
      TaskType.Http,
      TaskType.Bt,
    ])
  })
  it('null / empty parse to []', () => {
    expect(parseTypeParam(null)).toEqual([])
    expect(parseTypeParam('')).toEqual([])
  })
  it('serialize joins on comma', () => {
    expect(serializeTypeParam([TaskType.Http, TaskType.Magnet])).toBe(
      'http,magnet'
    )
    expect(serializeTypeParam([])).toBe('')
  })
})

describe('status filter', () => {
  const tasks = [
    fake({ id: 'a', type: TaskType.Http, status: TaskStatus.Downloading }),
    fake({ id: 'b', type: TaskType.Http, status: TaskStatus.Queued }),
    fake({ id: 'c', type: TaskType.Http, status: TaskStatus.Completed }),
    fake({ id: 'd', type: TaskType.Http, status: TaskStatus.Error }),
  ]

  it('defaults to no status filter when the param is absent or invalid', () => {
    expect(parseStatusParam(null)).toEqual([])
    expect(parseStatusParam('')).toEqual([])
    expect(parseStatusParam('nope')).toEqual([])
    expect(allStatusesSelected(parseStatusParam(null))).toBe(false)
  })

  it('parses a subset, dedupes, and keeps lifecycle order', () => {
    expect(parseStatusParam('completed,downloading,completed')).toEqual([
      TaskStatus.Downloading,
      TaskStatus.Completed,
    ])
  })

  it('round-trips subsets and omits an empty selection from the URL', () => {
    expect(serializeStatusParam([])).toBeNull()
    expect(parseStatusParam('none')).toEqual([])
    expect(
      serializeStatusParam([TaskStatus.Completed, TaskStatus.Queued])
    ).toBe('queued,completed')
    expect(serializeStatusParam([...STATUS_FILTER_ORDER])).toBe(
      STATUS_FILTER_ORDER.join(',')
    )
  })

  it('toggles one status while preserving canonical order', () => {
    expect(
      toggleStatusFilter(
        [TaskStatus.Queued, TaskStatus.Completed],
        TaskStatus.Downloading,
        true
      )
    ).toEqual([TaskStatus.Queued, TaskStatus.Downloading, TaskStatus.Completed])
    expect(
      toggleStatusFilter(
        [TaskStatus.Queued, TaskStatus.Downloading],
        TaskStatus.Queued,
        false
      )
    ).toEqual([TaskStatus.Downloading])
  })

  it('shows only selected statuses and all tasks when the selection is empty', () => {
    expect(
      applyFilter(tasks, 'all', [], '', [
        TaskStatus.Downloading,
        TaskStatus.Queued,
      ]).map((t) => t.id)
    ).toEqual(['a', 'b'])
    expect(applyFilter(tasks, 'all', [], '', []).map((t) => t.id)).toEqual([
      'a',
      'b',
      'c',
      'd',
    ])
  })

  it('counts tasks per status', () => {
    const counts = countTasksByStatus(tasks)
    expect(counts[TaskStatus.Downloading]).toBe(1)
    expect(counts[TaskStatus.Queued]).toBe(1)
    expect(counts[TaskStatus.Completed]).toBe(1)
    expect(counts[TaskStatus.Error]).toBe(1)
    expect(counts[TaskStatus.Paused]).toBe(0)
  })

  it('orders statuses by count descending with lifecycle tie-breaks', () => {
    expect(
      orderStatusesByCount({
        [TaskStatus.Completed]: 1,
        [TaskStatus.Downloading]: 5,
        [TaskStatus.Error]: 3,
      })
    ).toEqual([
      TaskStatus.Downloading,
      TaskStatus.Error,
      TaskStatus.Completed,
      TaskStatus.Queued,
      TaskStatus.FetchingMetadata,
      TaskStatus.MetadataReady,
      TaskStatus.Finalizing,
      TaskStatus.Seeding,
      TaskStatus.Paused,
    ])
  })
})

describe('taskMatchesQuery (finder)', () => {
  const t = fake({
    name: 'Ubuntu 24.04',
    uris: ['https://example.com/u.iso'],
    category: 'iso',
  })
  it('empty needle matches everything', () => {
    expect(taskMatchesQuery(t, '   ')).toBe(true)
  })
  it('matches name case-insensitively', () => {
    expect(taskMatchesQuery(t, 'UBUNTU')).toBe(true)
  })
  it('matches uri and category', () => {
    expect(taskMatchesQuery(t, 'example.com')).toBe(true)
    expect(taskMatchesQuery(t, 'iso')).toBe(true)
  })
  it('non-match returns false', () => {
    expect(taskMatchesQuery(t, 'fedora')).toBe(false)
  })
})
