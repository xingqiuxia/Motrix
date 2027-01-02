import { WarningIcon } from '@renderer/components/icons'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@renderer/components/ui/alert-dialog'
import { Button } from '@renderer/components/ui/button'
import { useExitSnapshot } from '@renderer/hooks/use-exit-snapshot'
import type { DownloadTask } from '@shared/types/task'
import { useTranslation } from 'react-i18next'
import type { RetryConflictReason } from './retry-already-downloaded-store'

export interface RetryAlreadyDownloadedDialogProps {
  open: boolean
  busy?: boolean
  target: DownloadTask | null
  reason?: RetryConflictReason
  onOpenChange: (open: boolean) => void
  onSkip: () => void
  onDelete: () => void
}

/**
 * Tells the user the failed task's target file is already downloaded or its
 * destination is already owned by another task, and lets them either skip the
 * retry or delete the stale failed task record.
 */
export function RetryAlreadyDownloadedDialog({
  open,
  busy,
  target,
  reason = 'downloaded',
  onOpenChange,
  onSkip,
  onDelete,
}: RetryAlreadyDownloadedDialogProps) {
  const { t } = useTranslation()
  const presentation = useExitSnapshot(open, { target, reason })

  if (!presentation.target) return null

  const duplicate = presentation.reason === 'duplicate'
  const current = presentation.target

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!busy) onOpenChange(nextOpen)
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="flex items-center gap-2">
            <WarningIcon className="size-5 shrink-0 text-amber-500" />
            <AlertDialogTitle>
              {t(
                duplicate
                  ? 'panel.downloads.action.retryDuplicateTaskTitle'
                  : 'panel.downloads.action.retryAlreadyDownloadedTitle'
              )}
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription>
            {t(
              duplicate
                ? 'panel.downloads.action.retryDuplicateTaskDescription'
                : 'panel.downloads.action.retryAlreadyDownloadedDescription',
              {
                name: current.finalName || current.name,
                path: current.finalPath || current.diskPath,
              }
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" disabled={busy} onClick={onSkip}>
            {t('panel.downloads.action.retryAlreadyDownloadedSkip')}
          </Button>
          <AlertDialogAction
            variant="destructive"
            disabled={busy || !open || !target}
            onClick={(event) => {
              event.preventDefault()
              onDelete()
            }}
          >
            {t('panel.downloads.action.retryAlreadyDownloadedDelete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
