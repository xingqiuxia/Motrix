import { RetryAlreadyDownloadedDialog } from './retry-already-downloaded-dialog'
import { useRetryAlreadyDownloadedStore } from './retry-already-downloaded-store'
import { useTaskActions } from './use-task-actions'

const EMPTY = [] as const

/**
 * Global host for the already-downloaded retry confirmation dialog.
 */
export function RetryAlreadyDownloadedDialogHost() {
  const state = useRetryAlreadyDownloadedStore()
  const actions = useTaskActions(EMPTY)
  const entry = state.targets[0]
  return (
    <RetryAlreadyDownloadedDialog
      open={state.open}
      busy={state.busy}
      target={entry?.task ?? null}
      reason={entry?.reason}
      onOpenChange={(open) => {
        if (!open) actions.skipRetryAlreadyDownloaded()
      }}
      onSkip={() => actions.skipRetryAlreadyDownloaded()}
      onDelete={() => void actions.deleteRetryAlreadyDownloaded()}
    />
  )
}
