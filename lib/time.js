const DAY_MS = 86_400_000

/** Build a Date from an injected clock, accepting either Date or epoch milliseconds. */
export function asDate(value) {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) throw new TypeError('personal-memory clock returned an invalid date')
  return date
}

/** Confidence for a confirmed memory at an instant, without mutating anything. */
export function confidenceAt(lastConfirmedAt, now, config) {
  if (!lastConfirmedAt) return 0
  const confirmed = Date.parse(lastConfirmedAt)
  if (!Number.isFinite(confirmed)) return 0
  const elapsed = Math.max(0, asDate(now).getTime() - confirmed)
  const steps = Math.floor(elapsed / (config.confidenceDecayDays * DAY_MS))
  return Math.max(0, config.confidenceInitial - steps * config.confidenceDecayAmount)
}

/** Add whole days to an ISO timestamp. */
export function addDays(iso, days) {
  return new Date(Date.parse(iso) + days * DAY_MS).toISOString()
}
