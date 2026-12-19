/** Shared failure type for the host and browser-facing service. */
export class MemoryError extends Error {
  /**
   * @param {string} code stable machine code
   * @param {string} message concise explanation for the user
   * @param {number} [status] HTTP status for the management API
   * @param {unknown} [details] optional structured context
   */
  constructor(code, message, status = 400, details) {
    super(message)
    this.name = 'MemoryError'
    this.code = code
    this.status = status
    if (details !== undefined) this.details = details
  }
}

/** Convert any thrown value into a stable API/tool failure. */
export function asMemoryError(error) {
  if (error instanceof MemoryError) return error
  return new MemoryError('internal', error instanceof Error ? error.message : String(error), 500)
}
