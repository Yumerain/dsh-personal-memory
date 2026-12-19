import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createApiHandler } from '../lib/api.js'
import { resolveConfig } from '../lib/config.js'
import { MemoryService } from '../lib/service.js'
import { MemoryStore } from '../lib/store.js'
import { createMemoryTool } from '../lib/tool.js'

function makeService() {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-personal-memory-api-'))
  const config = resolveConfig({ dbPath: join(dir, 'memory.sqlite') })
  const store = new MemoryStore({ dbPath: config.dbPath, config })
  return {
    service: new MemoryService(store, config),
    store,
    close() {
      try {
        store.close()
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    },
  }
}

async function withApi(service, fn) {
  const handler = createApiHandler(service)
  const server = http.createServer((req, res) => {
    void handler(req, res)
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const base = `http://127.0.0.1:${address.port}`
  try {
    await fn(base)
  } finally {
    server.closeAllConnections?.()
    await new Promise(resolve => server.close(resolve))
  }
}

async function json(base, path, options = {}) {
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      ...(options.body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(options.headers || {}),
    },
  })
  const body = await response.json()
  return { status: response.status, body }
}

test('management API uses the shared service and reports conflicts', async () => {
  const app = makeService()
  try {
    await withApi(app.service, async base => {
      const created = await json(base, '/personal-memory/api/create', {
        method: 'POST',
        body: JSON.stringify({
          content: '用户喜欢早上喝咖啡',
          type: 'preference',
          scene: 'work',
          scope: 'scene',
          weight: 60,
        }),
      })
      assert.equal(created.status, 201)
      assert.equal(created.body.memory.status, 'confirmed')
      const memory = created.body.memory

      const listed = await json(base, '/personal-memory/api/list?status=confirmed&q=%E5%92%96%E5%95%A1')
      assert.equal(listed.status, 200)
      assert.equal(listed.body.items.length, 1)
      assert.equal(listed.body.counts.confirmed, 1)
      assert.equal(listed.body.policy.temporaryTtlDays, 30)

      const fetched = await json(base, `/personal-memory/api/get?id=${encodeURIComponent(memory.id)}`)
      assert.equal(fetched.status, 200)
      assert.equal(fetched.body.memory.content, '用户喜欢早上喝咖啡')

      const updated = await json(base, '/personal-memory/api/update', {
        method: 'POST',
        body: JSON.stringify({ id: memory.id, version: memory.version, patch: { weight: 77 } }),
      })
      assert.equal(updated.status, 200)
      assert.equal(updated.body.memory.weight, 77)
      assert.equal(updated.body.memory.lastConfirmedAt, memory.lastConfirmedAt)

      const stale = await json(base, '/personal-memory/api/update', {
        method: 'POST',
        body: JSON.stringify({ id: memory.id, version: memory.version, patch: { weight: 1 } }),
      })
      assert.equal(stale.status, 409)
      assert.equal(stale.body.error, 'version-conflict')

      const empty = await json(base, '/personal-memory/api/create', {
        method: 'POST',
        body: JSON.stringify({ content: '   ', scene: 'work', scope: 'scene' }),
      })
      assert.equal(empty.status, 400)
      assert.equal(empty.body.error, 'empty-content')

      const deleted = await json(base, '/personal-memory/api/delete', {
        method: 'POST',
        body: JSON.stringify({ id: memory.id, version: updated.body.memory.version }),
      })
      assert.equal(deleted.status, 200)
      assert.equal(deleted.body.deleted, true)
      assert.equal(deleted.body.relatedCandidates, 0)
    })
  } finally {
    app.close()
  }
})

test('memory tool reads durable human messages as authority and does not trust model flags', async () => {
  const app = makeService()
  try {
    const actor = {
      id: 'agent-1',
      session: {
        header: { origin: undefined },
        deriveMessages: () => actor.messages,
      },
      messages: [],
    }
    const ctx = { workingDirectory: { get: () => join(tmpdir(), 'project') } }
    const tool = createMemoryTool(ctx, app.service)
    actor.messages = [
      {
        id: 'human-1',
        role: 'user',
        source: { kind: 'user' },
        content: [{ type: 'text', text: '记住，我不吃香菜。' }],
      },
    ]
    const saved = await tool.execute(
      {
        action: 'remember',
        content: '我不吃香菜',
        type: 'preference',
        evidence: '记住，我不吃香菜。',
      },
      { agent: actor },
    )
    assert.equal(saved.ok, true)
    assert.equal(saved.outcome, 'saved')
    assert.equal(saved.memory.scene, 'project')

    actor.messages = [
      ...actor.messages,
      { id: 'assistant-1', role: 'assistant', content: [{ type: 'text', text: '好的。' }] },
      {
        id: 'human-2',
        role: 'user',
        source: { kind: 'user' },
        content: [{ type: 'text', text: '我以前说过什么？' }],
      },
    ]
    const recalled = await tool.execute(
      { action: 'recall', usage: 'history', query: '香菜' },
      { agent: actor },
    )
    assert.equal(recalled.ok, true)
    assert.equal(recalled.items.length, 1)
    assert.equal(recalled.items[0].content, '我不吃香菜')

    const rejected = await tool.execute(
      {
        action: 'remember',
        content: '用户喜欢海边',
        evidence: '我不吃香菜',
      },
      { agent: actor },
    )
    assert.equal(rejected.ok, false)
    assert.equal(rejected.error.code, 'explicit-request-required')

    actor.messages = [
      ...actor.messages,
      {
        id: 'human-3',
        role: 'user',
        source: { kind: 'user' },
        content: [{ type: 'text', text: '记住用户喜欢海边。' }],
      },
    ]
    const mismatched = await tool.execute(
      {
        action: 'remember',
        content: '用户喜欢海边',
        evidence: '我不吃香菜',
      },
      { agent: actor },
    )
    assert.equal(mismatched.ok, false)
    assert.equal(mismatched.error.code, 'evidence-mismatch')

    const subagent = {
      ...actor,
      session: {
        header: { origin: 'subagent' },
        deriveMessages: () => actor.messages,
      },
    }
    const blocked = await tool.execute(
      { action: 'recall', query: '香菜' },
      { agent: subagent },
    )
    assert.equal(blocked.ok, false)
    assert.equal(blocked.error.code, 'subagent-forbidden')
  } finally {
    app.close()
  }
})
