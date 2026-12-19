/**
 * Host half of the personal memory bundle.
 *
 * Owns one local SQLite store and exposes it through the same application
 * service to two callers: the browser's authenticated management API and the
 * assistant's `memory` tool. The browser never executes SQL.
 */
import { resolveConfig } from './lib/config.js'
import { MemoryService } from './lib/service.js'
import { MemoryStore } from './lib/store.js'
import { MEMORY_ROUTE_PREFIX, createApiHandler } from './lib/api.js'
import { MEMORY_GUIDANCE, createMemoryTool } from './lib/tool.js'

export const name = 'personal-memory'
export const inject = ['tools', 'systemPrompt', 'workingDirectory']

function promptText() {
  return ({ agent }) => {
    if (!agent) return MEMORY_GUIDANCE
    return agent.session?.header?.origin === 'subagent' ? '' : MEMORY_GUIDANCE
  }
}

function forbidden(res) {
  const body = Buffer.from(JSON.stringify({ error: 'forbidden', message: '需要所有者权限' }))
  res.writeHead(403, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(body.length),
    'cache-control': 'no-store',
  })
  res.end(body)
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {Record<string, unknown>} [rawConfig]
 */
export function apply(ctx, rawConfig = {}) {
  const config = resolveConfig(rawConfig)
  const logger = ctx.logger
  const store = new MemoryStore({ dbPath: config.dbPath, config })
  const service = new MemoryService(store, config)

  ctx.effect(() => () => {
    store.close()
  }, 'personal-memory: close database')

  try {
    store.cleanup()
  } catch (error) {
    logger?.warn?.('personal-memory startup cleanup failed', error)
  }

  ctx.effect(() => {
    const timer = setInterval(() => {
      try {
        store.cleanup()
      } catch (error) {
        logger?.warn?.('personal-memory cleanup failed', error)
      }
    }, 10 * 60 * 1000)
    timer.unref?.()
    return () => clearInterval(timer)
  }, 'personal-memory: cleanup timer')

  ctx.effect(
    () => ctx.tools.register(createMemoryTool(ctx, service)),
    'personal-memory: assistant tool',
  )

  ctx.effect(
    () => ctx.systemPrompt.section({
      name: 'personal-memory',
      order: 2950,
      text: promptText(),
    }),
    'personal-memory: prompt section',
  )

  ctx.inject(['webServer'], webCtx => {
    const handle = createApiHandler(service, logger)
    webCtx.effect(
      () => webCtx.webServer.register({
        kind: 'prefix',
        path: MEMORY_ROUTE_PREFIX,
        auth: 'required',
        handler: (req, res, peer) => {
          if (peer?.principal?.kind !== 'owner') {
            forbidden(res)
            return
          }
          void handle(req, res)
        },
      }),
      'personal-memory: authenticated API',
    )
  })
}
