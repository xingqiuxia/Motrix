import { z } from 'zod'

/** Request to check whether a task's output file exists. */
export const checkTaskFileExistsPayloadSchema = z.object({
  taskId: z.string().trim().min(1),
})

export type CheckTaskFileExistsPayload = z.infer<
  typeof checkTaskFileExistsPayloadSchema
>

/** Result of checking whether a task's output file exists. */
export const checkTaskFileExistsResultSchema = z.object({
  exists: z.boolean(),
  // Size in bytes for a regular file; absent for directories, missing paths,
  // and inconclusive checks. Callers use it to distinguish a completed
  // download (size > 0) from an empty placeholder left by an interrupted run.
  size: z.number().int().nonnegative().optional(),
  // The desktop check can distinguish an absent path from an inconclusive check.
  unavailable: z.literal(true).optional(),
  // Another active task already owns this destination's staging slot, so a new
  // download with the same name would be skipped as a duplicate.
  activeOwnerTaskId: z.string().optional(),
})

export type CheckTaskFileExistsResult = z.infer<
  typeof checkTaskFileExistsResultSchema
>
