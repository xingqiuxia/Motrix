import { onOperatorSessionLost } from '@renderer/lib/operator-auth'
import type { DownloadTask } from '@shared/types/task'
import { create } from 'zustand'

export type RetryConflictReason = 'downloaded' | 'duplicate'

export interface RetryConflictTarget {
  task: DownloadTask
  reason: RetryConflictReason
}

/**
 * Shared state for the retry confirmation dialog shown when a failed task's
 * target file is already on disk with content or another active task owns the
 * same destination.
 */
export const useRetryAlreadyDownloadedStore = create<{
  open: boolean
  targets: readonly RetryConflictTarget[]
  busy: boolean
}>(() => ({
  open: false,
  targets: [],
  busy: false,
}))

onOperatorSessionLost(() =>
  useRetryAlreadyDownloadedStore.setState({
    open: false,
    targets: [],
    busy: false,
  })
)
