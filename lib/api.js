import { MemoryError, asMemoryError } from './errors.js'

/** Route prefix claimed by the bundle. */
export const MEMORY_ROUTE_PREFIX = '/personal-memory'
const API_BASE = `${MEMORY_ROUTE_PREFIX}/api`
const MAX_JSON_BYTES = 64 * 1024

function sendJson(res, status, body) {
  if (res.headersSent) {
    res.destroy()
    return
  }
  const payload = Buffer.from(JSON.stringify(body))
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(payload.length),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  res.end(payload)
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    req.on('data', chunk => {
      total += chunk.length
      if (total > limit) {
        reject(new MemoryError('body-too-large', '请求内容过大', 413))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
    req.on('aborted', () => reject(new MemoryError('request-aborted', '请求已取消', 400)))
  })
}

async function readJson(req) {
  const body = await readBody(req, MAX_JSON_BYTES)
  if (body.length === 0) return {}
  let value
  try {
    value = JSON.parse(body.toString('utf8'))
  } catch {
    throw new MemoryError('bad-json', '请求格式错误', 400)
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new MemoryError('bad-json', '请求内容必须是对象', 400)
  }
  return value
}

function objectField(value) {
  if (value === undefined) return {}
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new MemoryError('bad-request', 'patch 必须是对象', 400)
  }
  return value
}

function stringField(value, field) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new MemoryError('bad-request', `缺少 ${field}`, 400)
  }
  return value
}

function versionField(value) {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new MemoryError('bad-request', '缺少有效的版本号', 400)
  }
  return value
}

function listFilters(url) {
  const status = url.searchParams.get('status')
  const q = url.searchParams.get('q') ?? ''
  const type = url.searchParams.get('type') ?? ''
  const scene = url.searchParams.get('scene') ?? ''
  const needs = url.searchParams.get('needsVerification')
  return {
    ...(status === 'confirmed' || status === 'temporary' ? { status } : {}),
    q,
    type,
    scene,
    needsVerification: needs === '1' || needs === 'true',
  }
}

/**
 * Build the authenticated HTTP adapter. All writes go through the same
 * service the assistant tool uses; the browser never executes SQL.
 * @param {import('./service.js').MemoryService} service
 * @param {{warn?: (message: string, error?: unknown) => void}} [logger]
 */
export function createApiHandler(service, logger) {
  return async function handle(req, res) {
    try {
      const url = new URL(String(req.url), 'http://localhost')
      const pathname = url.pathname.endsWith('/') && url.pathname !== API_BASE
        ? url.pathname.slice(0, -1)
        : url.pathname
      if (!pathname.startsWith(`${API_BASE}/`) && pathname !== API_BASE) {
        throw new MemoryError('not-found', '接口不存在', 404)
      }
      if (pathname === `${API_BASE}/get`) {
        if (req.method !== 'GET') throw new MemoryError('method-not-allowed', '该接口只支持 GET', 405)
        const id = url.searchParams.get('id')
        if (typeof id !== 'string' || id === '') throw new MemoryError('bad-request', '缺少 id', 400)
        const memory = service.get(id)
        if (!memory) throw new MemoryError('not-found', '这条记忆不存在或已被删除', 404)
        sendJson(res, 200, { memory })
        return
      }
      if (pathname === `${API_BASE}/list`) {
        if (req.method !== 'GET') throw new MemoryError('method-not-allowed', '该接口只支持 GET', 405)
        sendJson(res, 200, service.list(listFilters(url)))
        return
      }
      if (req.method !== 'POST') throw new MemoryError('method-not-allowed', '该接口只支持 POST', 405)
      const body = await readJson(req)
      if (pathname === `${API_BASE}/create`) {
        const memory = service.createManual(body)
        sendJson(res, 201, { memory })
        return
      }
      if (pathname === `${API_BASE}/update`) {
        const memory = service.updateManual(
          stringField(body.id, 'id'),
          versionField(body.version),
          objectField(body.patch),
        )
        sendJson(res, 200, { memory })
        return
      }
      if (pathname === `${API_BASE}/confirm`) {
        const result = service.confirmManual(
          stringField(body.id, 'id'),
          versionField(body.version),
          objectField(body.patch),
        )
        sendJson(res, 200, result)
        return
      }
      if (pathname === `${API_BASE}/verify`) {
        const memory = service.verifyManual(stringField(body.id, 'id'), versionField(body.version))
        sendJson(res, 200, { memory })
        return
      }
      if (pathname === `${API_BASE}/uncertain`) {
        const memory = service.markUncertainManual(stringField(body.id, 'id'), versionField(body.version))
        sendJson(res, 200, { memory })
        return
      }
      if (pathname === `${API_BASE}/delete`) {
        const result = service.deleteManual(stringField(body.id, 'id'), versionField(body.version))
        sendJson(res, 200, result)
        return
      }
      throw new MemoryError('not-found', '接口不存在', 404)
    } catch (error) {
      const failure = asMemoryError(error)
      if (failure.status >= 500) logger?.warn?.('personal-memory API failed', error)
      if (!res.headersSent) {
        sendJson(res, failure.status, { error: failure.code, message: failure.message })
      } else {
        res.destroy()
      }
    }
  }
}
