import { ChevronDownIcon, ChevronUpIcon } from '@renderer/components/icons'
import {
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@renderer/components/ui/dropdown-menu'
import { TaskStatus as Status, type TaskStatus } from '@shared/types/task'
import { useTranslation } from 'react-i18next'
import { orderStatusesByCount, toggleStatusFilter } from './filter'
import type { TaskSort } from './sort'

const LABEL_KEY: Record<TaskStatus, string> = {
  [Status.Queued]: 'panel.downloads.status.queued',
  [Status.FetchingMetadata]: 'panel.downloads.status.fetchingMetadata',
  [Status.MetadataReady]: 'panel.downloads.status.metadataReady',
  [Status.Downloading]: 'panel.downloads.status.downloading',
  [Status.Finalizing]: 'panel.downloads.status.finalizing',
  [Status.Seeding]: 'panel.downloads.status.seeding',
  [Status.Paused]: 'panel.downloads.status.paused',
  [Status.Completed]: 'panel.downloads.status.completed',
  [Status.Error]: 'panel.downloads.status.error',
  [Status.Removed]: 'panel.downloads.status.error',
}

export interface StatusFilterMenuContentProps {
  selected: readonly TaskStatus[]
  counts?: Partial<Record<TaskStatus, number>>
  onChange: (next: TaskStatus[]) => void
  sort?: TaskSort
  onSort?: () => void
}

export function StatusFilterMenuContent({
  selected,
  counts,
  onChange,
  sort,
  onSort,
}: StatusFilterMenuContentProps) {
  const { t } = useTranslation()
  const orderedStatuses = orderStatusesByCount(counts)

  return (
    <>
      <DropdownMenuGroup>
        <DropdownMenuLabel>
          {t('panel.downloads.statusFilter.title')}
        </DropdownMenuLabel>
        <DropdownMenuItem
          disabled={selected.length === 0}
          onClick={() => onChange([])}
        >
          <span className="flex-1">
            {t('panel.downloads.statusFilter.clear')}
          </span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {orderedStatuses.map((status) => (
          <DropdownMenuCheckboxItem
            key={status}
            checked={selected.includes(status)}
            closeOnClick={false}
            onCheckedChange={(checked) =>
              onChange(toggleStatusFilter(selected, status, checked))
            }
          >
            <span className="flex-1">{t(LABEL_KEY[status])}</span>
            {counts && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {counts[status] ?? 0}
              </span>
            )}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuGroup>
      {onSort && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onSort}>
            <span className="flex-1">
              {t('panel.downloads.statusFilter.sortByStatus')}
            </span>
            {sort?.column === 'status' &&
              (sort.direction === 'asc' ? (
                <ChevronUpIcon className="ms-auto size-3" />
              ) : (
                <ChevronDownIcon className="ms-auto size-3" />
              ))}
          </DropdownMenuItem>
        </>
      )}
    </>
  )
}
