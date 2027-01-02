import '@renderer/lib/i18n'
import '@testing-library/jest-dom/vitest'
import { holdExitAnimation } from '@test-utils/hold-exit-animation'
import { makeDownloadTask } from '@test-utils/task'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RetryAlreadyDownloadedDialog } from './retry-already-downloaded-dialog'

describe('RetryAlreadyDownloadedDialog', () => {
  it('finishes its exit with the original task description after the target is cleared', async () => {
    const props = {
      onOpenChange: vi.fn(),
      onSkip: vi.fn(),
      onDelete: vi.fn(),
    }
    const view = render(
      <RetryAlreadyDownloadedDialog
        open
        reason="duplicate"
        target={makeDownloadTask({
          name: 'sample.mp4',
          finalName: 'sample.mp4',
          finalPath: '/downloads/sample.mp4',
        })}
        {...props}
      />
    )
    const dialog = screen.getByRole('alertdialog')
    const content = dialog.textContent
    const finish = holdExitAnimation(dialog)
    view.rerender(
      <RetryAlreadyDownloadedDialog
        open={false}
        reason="downloaded"
        target={null}
        {...props}
      />
    )
    expect(dialog).toHaveAttribute('data-closed')
    expect(dialog.textContent).toBe(content)
    fireEvent.click(screen.getByRole('button', { name: 'Delete Failed Task' }))
    expect(props.onDelete).not.toHaveBeenCalled()
    await finish()
  })

  it('does not render when target is null', () => {
    const { container } = render(
      <RetryAlreadyDownloadedDialog
        open={true}
        target={null}
        onOpenChange={vi.fn()}
        onSkip={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(container.firstChild).toBeNull()
  })

  it('renders title and description with task name and path when open', () => {
    const task = makeDownloadTask({
      id: 't1',
      name: 'sample.mp4',
      finalName: 'sample.mp4',
      finalPath: '/downloads/sample.mp4',
    })
    render(
      <RetryAlreadyDownloadedDialog
        open={true}
        target={task}
        onOpenChange={vi.fn()}
        onSkip={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByText('Download Already Complete')).toBeDefined()
    expect(
      screen.getByText(/“sample\.mp4” has already been downloaded to/)
    ).toBeDefined()
    expect(screen.getByText(/\/downloads\/sample\.mp4/)).toBeDefined()
  })

  it('explains a duplicate destination when another task owns it', () => {
    const task = makeDownloadTask({
      id: 't1',
      name: 'sample.mp4',
      finalName: 'sample.mp4',
      finalPath: '/downloads/sample.mp4',
    })
    render(
      <RetryAlreadyDownloadedDialog
        open={true}
        reason="duplicate"
        target={task}
        onOpenChange={vi.fn()}
        onSkip={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByText('File or Task Already Exists')).toBeDefined()
    expect(
      screen.getByText(
        /A file or download task named “sample\.mp4” already exists at/
      )
    ).toBeDefined()
  })

  it('calls onSkip when the skip button is clicked', () => {
    const task = makeDownloadTask({ id: 't1', name: 'sample.mp4' })
    const onSkip = vi.fn()
    render(
      <RetryAlreadyDownloadedDialog
        open={true}
        target={task}
        onOpenChange={vi.fn()}
        onSkip={onSkip}
        onDelete={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Skip Task' }))
    expect(onSkip).toHaveBeenCalledTimes(1)
  })

  it('calls onDelete when the delete button is clicked', () => {
    const task = makeDownloadTask({ id: 't1', name: 'sample.mp4' })
    const onDelete = vi.fn()
    render(
      <RetryAlreadyDownloadedDialog
        open={true}
        target={task}
        onOpenChange={vi.fn()}
        onSkip={vi.fn()}
        onDelete={onDelete}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Delete Failed Task' }))
    expect(onDelete).toHaveBeenCalledTimes(1)
  })

  it('disables both buttons when busy is true', () => {
    const task = makeDownloadTask({ id: 't1', name: 'sample.mp4' })
    render(
      <RetryAlreadyDownloadedDialog
        open={true}
        busy={true}
        target={task}
        onOpenChange={vi.fn()}
        onSkip={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByRole('button', { name: 'Skip Task' })).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Delete Failed Task' })
    ).toBeDisabled()
  })
})
