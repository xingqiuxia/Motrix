import '@testing-library/jest-dom/vitest'
import '@renderer/lib/i18n'
import { DirectionProvider } from '@renderer/components/ui/direction'
import { TaskStatus } from '@shared/types/task'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultTaskColumns } from './columns'
import { STATUS_FILTER_ORDER } from './filter'
import { nextTaskSort, type TaskSort } from './sort'
import { TaskColumnHeader } from './task-column-header'
import { useDownloadsView } from './view-preferences'

beforeEach(() => useDownloadsView.setState({ columns: defaultTaskColumns() }))

const headerCheckbox = {
  checked: false,
  indeterminate: false,
  onChange: () => {},
}

describe('TaskColumnHeader', () => {
  it('uses column semantics and only displays the active chevron', async () => {
    const user = userEvent.setup()
    const { container, rerender } = render(
      <TaskColumnHeader
        headerCheckbox={headerCheckbox}
        sort={null}
        onSort={() => {}}
      />
    )
    expect(
      screen.getByRole('checkbox', { name: 'Select All Tasks' })
    ).not.toBeChecked()
    expect(container.querySelectorAll('button svg')).toHaveLength(1)
    const created = screen.getByRole('button', {
      name: 'Date created: descending',
    })
    expect(created).toHaveAttribute('aria-pressed', 'true')
    expect(created).toHaveAttribute('title', 'Sort Date created ascending')
    expect(
      screen.getByRole('columnheader', { name: /Date created/ })
    ).toHaveAttribute('aria-sort', 'descending')
    const download = screen.getByRole('button', { name: 'Download speed' })
    expect(download).toHaveTextContent(/^Download$/)
    expect(download).toHaveAttribute('title', 'Sort Download speed descending')
    await user.hover(screen.getByRole('button', { name: 'Name' }))
    expect(container.querySelectorAll('button svg')).toHaveLength(1)
    rerender(
      <TaskColumnHeader
        headerCheckbox={headerCheckbox}
        sort={{ column: 'name', direction: 'asc' }}
        onSort={() => {}}
      />
    )
    expect(container.querySelectorAll('button svg')).toHaveLength(1)
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute(
      'aria-sort',
      'ascending'
    )
    expect(
      screen.getByRole('columnheader', { name: /Date created/ })
    ).not.toHaveAttribute('aria-sort')
  })

  it('reverses sorting repeatedly by keyboard without reaching the list handler', async () => {
    const onKeyDown = vi.fn()
    const user = userEvent.setup()
    function Harness() {
      const [sort, setSort] = useState<TaskSort>(null)
      return (
        <div role="listbox" tabIndex={0} onKeyDown={onKeyDown}>
          <TaskColumnHeader
            headerCheckbox={headerCheckbox}
            sort={sort}
            onSort={(column) =>
              setSort((current) => nextTaskSort(current, column))
            }
          />
        </div>
      )
    }
    render(<Harness />)
    const button = screen.getByRole('button', { name: 'Name' })
    button.focus()
    await user.keyboard(' ')
    expect(button).toHaveAccessibleName('Name: ascending')
    await user.keyboard('{Enter}')
    expect(button).toHaveAccessibleName('Name: descending')
    await user.keyboard(' ')
    expect(button).toHaveAccessibleName('Name: ascending')
    expect(onKeyDown).not.toHaveBeenCalled()
  })

  it('allows keyboard resizing and reordering without sorting', () => {
    const onSort = vi.fn()
    render(
      <TaskColumnHeader
        headerCheckbox={headerCheckbox}
        sort={null}
        onSort={onSort}
      />
    )
    fireEvent.keyDown(
      screen.getByRole('separator', { name: 'Resize Name column' }),
      { key: 'ArrowRight' }
    )
    expect(useDownloadsView.getState().columns[0].width).toBe(216)
    fireEvent.keyDown(screen.getByRole('button', { name: 'Name' }), {
      key: 'ArrowRight',
      shiftKey: true,
      altKey: true,
    })
    expect(
      useDownloadsView
        .getState()
        .columns.slice(0, 2)
        .map((column) => column.id)
    ).toEqual(['size', 'name'])
    expect(onSort).not.toHaveBeenCalled()
  })

  it('still consumes column drops and reorders columns', () => {
    const onSort = vi.fn()
    render(
      <TaskColumnHeader
        headerCheckbox={headerCheckbox}
        sort={null}
        onSort={onSort}
      />
    )
    const dataTransfer = { effectAllowed: 'none', setData: vi.fn() }
    fireEvent.dragStart(screen.getByRole('button', { name: 'Size' }), {
      dataTransfer,
    })
    expect(dataTransfer.effectAllowed).toBe('move')
    const target = screen.getByRole('columnheader', { name: /Name/ })
    expect(fireEvent.dragOver(target, { dataTransfer })).toBe(false)
    expect(fireEvent.drop(target, { dataTransfer })).toBe(false)
    expect(
      useDownloadsView
        .getState()
        .columns.slice(0, 2)
        .map((column) => column.id)
    ).toEqual(['size', 'name'])
    expect(onSort).not.toHaveBeenCalled()
    expect(fireEvent.drop(target, { dataTransfer })).toBe(true)
  })

  it('resizes and reorders RTL columns toward their visual neighbor', () => {
    render(
      <DirectionProvider direction="rtl">
        <TaskColumnHeader
          headerCheckbox={headerCheckbox}
          sort={null}
          onSort={() => {}}
        />
      </DirectionProvider>
    )
    fireEvent.keyDown(
      screen.getByRole('separator', { name: 'Resize Name column' }),
      { key: 'ArrowLeft' }
    )
    expect(useDownloadsView.getState().columns[0].width).toBe(216)
    fireEvent.keyDown(screen.getByRole('button', { name: 'Name' }), {
      key: 'ArrowLeft',
      shiftKey: true,
      altKey: true,
    })
    expect(
      useDownloadsView
        .getState()
        .columns.slice(0, 2)
        .map((column) => column.id)
    ).toEqual(['size', 'name'])
  })

  it('opens the shadcn context menu to choose columns', async () => {
    render(
      <TaskColumnHeader
        headerCheckbox={headerCheckbox}
        sort={null}
        onSort={() => {}}
      />
    )
    fireEvent.contextMenu(screen.getByRole('button', { name: 'Name' }))
    expect(
      await screen.findByRole('menuitemcheckbox', { name: 'Name' })
    ).toHaveAttribute('aria-disabled', 'true')
    const eta = screen.getByRole('menuitemcheckbox', { name: 'ETA' })
    expect(eta).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(eta)
    expect(
      useDownloadsView.getState().columns.find((column) => column.id === 'eta')
        ?.visible
    ).toBe(false)
  })

  it('multi-selects statuses from the status column header', async () => {
    const onSort = vi.fn()
    const user = userEvent.setup()
    function Harness() {
      const [selected, setSelected] = useState<TaskStatus[]>([])
      return (
        <TaskColumnHeader
          headerCheckbox={headerCheckbox}
          sort={null}
          onSort={onSort}
          statusFilter={{
            selected,
            counts: {
              [TaskStatus.Downloading]: 2,
              [TaskStatus.Completed]: 1,
            },
            onChange: setSelected,
          }}
        />
      )
    }
    render(<Harness />)
    const trigger = screen.getByRole('button', {
      name: /Status, 0 of 9 selected/,
    })
    expect(screen.queryByTestId('status-filter-active')).toBeNull()
    await user.click(trigger)
    const clear = await screen.findByRole('menuitem', {
      name: 'Show all statuses',
    })
    const options = screen.getAllByRole('menuitemcheckbox')
    expect(options[0]).toHaveTextContent(/Downloading/)
    expect(options[1]).toHaveTextContent(/Completed/)
    expect(clear).toHaveAttribute('aria-disabled', 'true')
    const completed = screen.getByRole('menuitemcheckbox', {
      name: /Completed/,
    })
    expect(completed).toHaveAttribute('aria-checked', 'false')
    expect(completed).toHaveTextContent('1')

    await user.click(completed)
    expect(completed).toHaveAttribute('aria-checked', 'true')
    expect(trigger).toHaveAccessibleName(/Status, 1 of 9 selected/)
    expect(screen.getByTestId('status-filter-active')).toBeInTheDocument()
    expect(screen.getByRole('menu')).toBeInTheDocument()
    expect(clear).not.toHaveAttribute('aria-disabled', 'true')

    await user.click(clear)
    expect(trigger).toHaveAccessibleName(/Status, 0 of 9 selected/)
    expect(screen.queryByTestId('status-filter-active')).toBeNull()

    await user.click(trigger)
    await user.click(screen.getByRole('menuitem', { name: 'Sort by status' }))
    expect(onSort).toHaveBeenCalledWith('status')
  })
})
