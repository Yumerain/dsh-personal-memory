import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { apply } from '../index.js'

test('host entry registers the tool, prompt, owner-gated route and closes its store', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-personal-memory-plugin-'))
  const dbPath = join(dir, 'memory.sqlite')
  const disposers = []
  const tools = []
  const sections = []
  let route
  const ctx = {
    logger: { warn() {} },
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') disposers.push(dispose)
      return dispose
    },
    tools: {
      register(tool) {
        tools.push(tool)
        return () => {}
      },
    },
    systemPrompt: {
      section(section) {
        sections.push(section)
        return () => {}
      },
    },
    inject(_dependencies, callback) {
      callback({
        effect(fn) {
          const dispose = fn()
          if (typeof dispose === 'function') disposers.push(dispose)
          return dispose
        },
        webServer: {
          register(registration) {
            route = registration
            return () => {}
          },
        },
      })
    },
  }
  try {
    apply(ctx, { dbPath })
    assert.equal(tools.length, 1)
    assert.equal(tools[0].name, 'memory')
    assert.ok(tools[0].parameters.properties.action.enum.includes('verify'))
    assert.equal(Object.hasOwn(tools[0].parameters.properties, 'weight'), false)
    assert.equal(sections.length, 1)
    assert.equal(sections[0].name, 'personal-memory')
    assert.ok(route)
    assert.equal(route.kind, 'prefix')
    assert.equal(route.path, '/personal-memory')
    assert.equal(route.auth, 'required')

    let status
    let body
    route.handler(
      {},
      {
        headersSent: false,
        writeHead(code) {
          status = code
        },
        end(value) {
          body = Buffer.from(value).toString('utf8')
        },
      },
      { principal: { kind: 'not-owner' } },
    )
    assert.equal(status, 403)
    assert.equal(JSON.parse(body).error, 'forbidden')
    assert.ok(existsSync(dbPath))
  } finally {
    for (const dispose of disposers.reverse()) dispose()
    rmSync(dir, { recursive: true, force: true })
  }
})
