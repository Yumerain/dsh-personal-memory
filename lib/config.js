import { homedir } from 'node:os'
import { join } from 'node:path'

/** First-release tunables. Authorization and scene checks never depend on these scores. */
export const DEFAULTS = Object.freeze({
  weightDefault: 50,
  weightExplicit: 70,
  weightDeltaMax: 5,
  confidenceInitial: 100,
  confidenceDecayDays: 90,
  confidenceDecayAmount: 10,
  confidenceVerifyThreshold: 60,
  temporaryTtlDays: 30,
  maxContentLength: 4000,
  maxSpecificScenes: 20,
  maxSceneLength: 80,
  longTermRetention: 'long_term',
  naturalRetention: 'natural',
})

/** Default SQLite location under the current DSH home. */
export function defaultDbPath(env = process.env) {
  const home = env.DSH_HOME || join(homedir(), '.dsh')
  return join(home, 'storages', 'personal-memory', 'memory.sqlite')
}

/**
 * Resolve the plugin's centrally owned defaults. The management page and the
 * assistant share the resulting object; invalid tuning fails at activation.
 * @param {Record<string, unknown>} [overrides]
 */
export function resolveConfig(overrides = {}) {
  const input = overrides && typeof overrides === 'object' && !Array.isArray(overrides) ? overrides : {}
  const config = { ...DEFAULTS, ...input }
  const integers = [
    ['weightDefault', 0, 100],
    ['weightExplicit', 0, 100],
    ['weightDeltaMax', 1, 5],
    ['confidenceInitial', 0, 100],
    ['confidenceDecayDays', 1, 3650],
    ['confidenceDecayAmount', 1, 100],
    ['confidenceVerifyThreshold', 0, 100],
    ['temporaryTtlDays', 1, 3650],
    ['maxContentLength', 1, 20000],
    ['maxSpecificScenes', 1, 100],
    ['maxSceneLength', 1, 200],
  ]
  for (const [key, min, max] of integers) {
    const value = config[key]
    if (!Number.isSafeInteger(value) || value < min || value > max) {
      throw new TypeError(`personal-memory config ${key} must be an integer from ${min} to ${max}`)
    }
  }
  if (config.confidenceVerifyThreshold > config.confidenceInitial) {
    throw new TypeError('personal-memory confidenceVerifyThreshold cannot exceed confidenceInitial')
  }
  if (config.longTermRetention === config.naturalRetention) {
    throw new TypeError('personal-memory retention values must differ')
  }
  if (typeof config.dbPath !== 'string' || config.dbPath.trim() === '') {
    config.dbPath = defaultDbPath()
  } else {
    config.dbPath = config.dbPath.trim()
  }
  return config
}
