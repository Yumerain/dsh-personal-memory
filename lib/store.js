import { randomUUID } from 'node:crypto'
import { chmodSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { MemoryError } from './errors.js'
import { addDays, asDate, confidenceAt } from './time.js'

export const TYPES = Object.freeze(['fact', 'preference', 'experience', 'ongoing', 'boundary', 'growth'])
export const SCOPES = Object.freeze(['general', 'scene', 'specific'])
export const RETENTIONS = Object.freeze(['long_term', 'natural'])
export const STATUSES = Object.freeze(['confirmed', 'temporary'])
export const SOURCES = Object.freeze([
  'manual',
  'explicit',
  'instruction',
  'observation',
  'suggestion',
  'manual_correction',
  'assistant_correction',
])

const MEMORY_COLUMNS = `
  m.id, m.type, m.content, m.fact_key, m.topic, m.scene, m.scope, m.specific_scenes,
  m.sensitive, m.weight, m.confidence, m.status, m.needs_verification, m.retention,
  m.source, m.source_note, m.related_memory_id, m.created_at, m.last_confirmed_at,
  m.last_accessed_at, m.last_modified_at, m.expires_at, m.access_count, m.version,
  (SELECT COUNT(*) FROM memories c WHERE c.related_memory_id = m.id) AS linked_candidate_count,
  (SELECT r.content FROM memories r WHERE r.id = m.related_memory_id) AS related_content,
  (SELECT r.status FROM memories r WHERE r.id = m.related_memory_id) AS related_status
`

const SCHEMA = `
CREATE TABLE IF NOT EXISTS memories (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('fact','preference','experience','ongoing','boundary','growth')),
  content TEXT NOT NULL,
  fact_key TEXT NOT NULL,
  topic TEXT,
  scene TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('general','scene','specific')),
  specific_scenes TEXT NOT NULL,
  sensitive INTEGER NOT NULL CHECK (sensitive IN (0,1)),
  weight INTEGER NOT NULL CHECK (weight BETWEEN 0 AND 100),
  confidence INTEGER CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 100),
  status TEXT NOT NULL CHECK (status IN ('confirmed','temporary')),
  needs_verification INTEGER NOT NULL CHECK (needs_verification IN (0,1)),
  retention TEXT NOT NULL CHECK (retention IN ('long_term','natural')),
  source TEXT NOT NULL,
  source_note TEXT,
  related_memory_id TEXT REFERENCES memories(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  last_confirmed_at TEXT,
  last_accessed_at TEXT,
  last_modified_at TEXT NOT NULL,
  expires_at TEXT,
  access_count INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  CHECK (
    (status = 'temporary' AND confidence IS NULL)
    OR (status = 'confirmed' AND confidence IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS memories_status_idx ON memories(status);
CREATE INDEX IF NOT EXISTS memories_fact_idx ON memories(fact_key);
CREATE INDEX IF NOT EXISTS memories_scope_idx ON memories(scope, scene);
CREATE INDEX IF NOT EXISTS memories_related_idx ON memories(related_memory_id);
CREATE INDEX IF NOT EXISTS memories_expires_idx ON memories(expires_at);

CREATE TABLE IF NOT EXISTS memory_weight_adjustments (
  memory_id TEXT NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
  event_key TEXT NOT NULL,
  delta INTEGER NOT NULL CHECK (delta BETWEEN -5 AND 5 AND delta <> 0),
  created_at TEXT NOT NULL,
  PRIMARY KEY (memory_id, event_key)
);
`

/** Strip punctuation and spacing so one fact is not stored twice under different punctuation. */
export function factKeyOf(content) {
  return content.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]/gu, '')
}

function requireText(value, code, message) {
  if (typeof value !== 'string') throw new MemoryError(code, message)
  const text = value.trim()
  if (text === '') throw new MemoryError(code, message)
  return text
}

function requireInteger(value, code, message) {
  if (!Number.isSafeInteger(value)) throw new MemoryError(code, message)
  return value
}

function normalizeType(value) {
  if (!TYPES.includes(value)) throw new MemoryError('invalid-type', '记忆类型无效')
  return value
}

function normalizeRetention(value) {
  if (!RETENTIONS.includes(value)) throw new MemoryError('invalid-retention', '保留方式无效')
  return value
}

function normalizeSource(value) {
  if (!SOURCES.includes(value)) throw new MemoryError('invalid-source', '记忆来源无效')
  return value
}

function normalizeSceneValue(value, category, config) {
  const text = typeof value === 'string' ? value.trim() : ''
  if (text === '') return category === 'general' ? 'general' : ''
  if (text.length > config.maxSceneLength) throw new MemoryError('invalid-scene', '场景名称过长')
  if (/[\u0000-\u001f\u007f]/u.test(text)) throw new MemoryError('invalid-scene', '场景名称包含不可见字符')
  return text
}

function normalizeSpecificScenes(value, config) {
  if (value === undefined) return []
  if (!Array.isArray(value)) throw new MemoryError('invalid-scene', '指定场景必须是场景列表')
  const result = []
  for (const item of value) {
    if (typeof item !== 'string') throw new MemoryError('invalid-scene', '指定场景必须是文本')
    const scene = item.trim()
    if (scene === '') continue
    if (scene.length > config.maxSceneLength) throw new MemoryError('invalid-scene', '场景名称过长')
    if (/[\u0000-\u001f\u007f]/u.test(scene)) throw new MemoryError('invalid-scene', '场景名称包含不可见字符')
    if (!result.includes(scene)) result.push(scene)
    if (result.length > config.maxSpecificScenes) throw new MemoryError('invalid-scene', '指定场景数量过多')
  }
  return result
}

function normalizeScope(scope, scene, specificScenes, config) {
  if (!SCOPES.includes(scope)) throw new MemoryError('invalid-scope', '适用范围无效')
  if (scope === 'general') return { scope, scene: normalizeSceneValue(scene, 'general', config), specificScenes: [] }
  if (scope === 'scene') {
    const normalized = normalizeSceneValue(scene, 'scene', config)
    if (normalized === '') throw new MemoryError('invalid-scene', '所属场景不能为空')
    return { scope, scene: normalized, specificScenes: [] }
  }
  const normalized = normalizeSpecificScenes(specificScenes, config)
  if (normalized.length === 0) throw new MemoryError('invalid-scene', '至少需要指定一个场景')
  return {
    scope,
    scene: normalizeSceneValue(scene, 'scene', config) || normalized[0],
    specificScenes: normalized,
  }
}

function sourceNoteOf(value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed.slice(0, 240)
}

function booleanOf(value, fallback) {
  return value === undefined ? fallback : Boolean(value)
}

export class MemoryStore {
  /**
   * @param {{dbPath: string, now?: () => Date | number, config: ReturnType<import('./config.js').resolveConfig>}} options
   */
  constructor({ dbPath, now = () => new Date(), config }) {
    this.config = config
    this.now = now
    this.dbPath = dbPath
    this.closed = false
    if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true, mode: 0o700 })
    this.db = new DatabaseSync(dbPath)
    if (dbPath !== ':memory:') {
      try {
        chmodSync(dbPath, 0o600)
      } catch {
        // The containing directory is private even when a filesystem refuses chmod.
      }
    }
    this.db.exec('PRAGMA foreign_keys = ON')
    this.db.exec('PRAGMA busy_timeout = 5000')
    if (dbPath !== ':memory:') {
      try {
        this.db.exec('PRAGMA journal_mode = WAL')
      } catch {
        // WAL is an optimization; the store still works on filesystems without it.
      }
    }
    this.db.exec(SCHEMA)
  }

  close() {
    if (this.closed) return
    this.closed = true
    this.db.close()
  }

  nowDate() {
    return asDate(this.now())
  }

  nowIso() {
    return this.nowDate().toISOString()
  }

  transaction(fn) {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const result = fn()
      this.db.exec('COMMIT')
      return result
    } catch (error) {
      try {
        this.db.exec('ROLLBACK')
      } catch {
        // Keep the original failure.
      }
      throw error
    }
  }

  rowToMemory(row) {
    if (!row) return null
    return {
      id: row.id,
      type: row.type,
      content: row.content,
      topic: row.topic ?? null,
      scene: row.scene,
      scope: row.scope,
      specificScenes: this.parseSpecificScenes(row.specific_scenes),
      sensitive: Boolean(row.sensitive),
      weight: row.weight,
      confidence: row.confidence === null || row.confidence === undefined ? null : row.confidence,
      status: row.status,
      needsVerification: Boolean(row.needs_verification),
      retention: row.retention,
      source: row.source,
      sourceNote: row.source_note ?? null,
      relatedMemoryId: row.related_memory_id ?? null,
      relatedMemoryContent: row.related_content ?? null,
      relatedMemoryStatus: row.related_status ?? null,
      linkedCandidateCount: Number(row.linked_candidate_count ?? 0),
      createdAt: row.created_at,
      lastConfirmedAt: row.last_confirmed_at ?? null,
      lastAccessedAt: row.last_accessed_at ?? null,
      lastModifiedAt: row.last_modified_at,
      expiresAt: row.expires_at ?? null,
      accessCount: row.access_count,
      version: row.version,
    }
  }

  parseSpecificScenes(value) {
    try {
      const parsed = JSON.parse(value)
      return Array.isArray(parsed) ? parsed.filter(item => typeof item === 'string') : []
    } catch {
      return []
    }
  }

  validateCreate(input, meta) {
    const content = requireText(input.content, 'empty-content', '记忆内容不能为空')
    if (content.length > this.config.maxContentLength) {
      throw new MemoryError('content-too-long', `记忆内容不能超过 ${this.config.maxContentLength} 个字符`)
    }
    const type = normalizeType(input.type ?? 'fact')
    const scope = input.scope ?? meta.defaultScope ?? 'scene'
    const rawScene = input.scene ?? meta.scene ?? (scope === 'general' ? 'general' : '')
    const normalizedScope = normalizeScope(scope, rawScene, input.specificScenes ?? [], this.config)
    const weight = requireInteger(
      input.weight ?? meta.defaultWeight ?? this.config.weightDefault,
      'invalid-weight',
      '权重必须是 0 到 100 的整数',
    )
    if (weight < 0 || weight > 100) throw new MemoryError('invalid-weight', '权重必须是 0 到 100 的整数')
    return {
      content,
      factKey: factKeyOf(content),
      topic: typeof input.topic === 'string' && input.topic.trim() !== '' ? input.topic.trim().slice(0, 80) : null,
      type,
      scene: normalizedScope.scene,
      scope: normalizedScope.scope,
      specificScenes: normalizedScope.specificScenes,
      sensitive: booleanOf(input.sensitive, false),
      weight,
      retention: normalizeRetention(input.retention ?? meta.defaultRetention ?? this.config.naturalRetention),
    }
  }

  resolvePatch(current, patch) {
    const content = patch.content === undefined
      ? current.content
      : requireText(patch.content, 'empty-content', '记忆内容不能为空')
    if (content.length > this.config.maxContentLength) {
      throw new MemoryError('content-too-long', `记忆内容不能超过 ${this.config.maxContentLength} 个字符`)
    }
    const type = patch.type === undefined ? current.type : normalizeType(patch.type)
    const scope = patch.scope === undefined ? current.scope : patch.scope
    const scene = patch.scene === undefined ? current.scene : patch.scene
    const specificScenes = patch.specificScenes === undefined
      ? current.specificScenes
      : normalizeSpecificScenes(patch.specificScenes, this.config)
    const normalizedScope = normalizeScope(scope, scene, specificScenes, this.config)
    const weight = patch.weight === undefined
      ? current.weight
      : requireInteger(patch.weight, 'invalid-weight', '权重必须是 0 到 100 的整数')
    if (weight < 0 || weight > 100) throw new MemoryError('invalid-weight', '权重必须是 0 到 100 的整数')
    const retention = patch.retention === undefined ? current.retention : normalizeRetention(patch.retention)
    const sensitive = patch.sensitive === undefined ? current.sensitive : Boolean(patch.sensitive)
    const needsVerification = patch.needsVerification === undefined
      ? current.needsVerification
      : Boolean(patch.needsVerification)
    return {
      content,
      factKey: factKeyOf(content),
      topic: patch.topic === undefined
        ? current.topic
        : (typeof patch.topic === 'string' && patch.topic.trim() !== '' ? patch.topic.trim().slice(0, 80) : null),
      type,
      scene: normalizedScope.scene,
      scope: normalizedScope.scope,
      specificScenes: normalizedScope.specificScenes,
      sensitive,
      weight,
      retention,
      needsVerification,
    }
  }

  findActiveDuplicate(fields, excludeId = '') {
    let row
    if (fields.scope === 'general') {
      row = this.db
        .prepare(`SELECT ${MEMORY_COLUMNS} FROM memories m
          WHERE m.fact_key = ? AND m.scope = 'general' AND m.id <> ? AND m.status IN ('confirmed','temporary')
          ORDER BY CASE m.status WHEN 'confirmed' THEN 0 ELSE 1 END, m.created_at ASC LIMIT 1`)
        .get(fields.factKey, excludeId)
    } else if (fields.scope === 'scene') {
      row = this.db
        .prepare(`SELECT ${MEMORY_COLUMNS} FROM memories m
          WHERE m.fact_key = ? AND m.scope = 'scene' AND m.scene = ? AND m.id <> ? AND m.status IN ('confirmed','temporary')
          ORDER BY CASE m.status WHEN 'confirmed' THEN 0 ELSE 1 END, m.created_at ASC LIMIT 1`)
        .get(fields.factKey, fields.scene, excludeId)
    } else {
      row = this.db
        .prepare(`SELECT ${MEMORY_COLUMNS} FROM memories m
          WHERE m.fact_key = ? AND m.scope = 'specific' AND m.specific_scenes = ? AND m.id <> ? AND m.status IN ('confirmed','temporary')
          ORDER BY CASE m.status WHEN 'confirmed' THEN 0 ELSE 1 END, m.created_at ASC LIMIT 1`)
        .get(fields.factKey, JSON.stringify(fields.specificScenes), excludeId)
    }
    return this.rowToMemory(row)
  }

  getRow(id) {
    return this.db.prepare(`SELECT ${MEMORY_COLUMNS} FROM memories m WHERE m.id = ?`).get(id)
  }

  counts() {
    const rows = this.db.prepare('SELECT status, COUNT(*) AS count FROM memories GROUP BY status').all()
    const result = { confirmed: 0, temporary: 0 }
    for (const row of rows) result[row.status] = Number(row.count)
    return result
  }

  scenes() {
    const rows = this.db.prepare('SELECT scene, specific_scenes FROM memories').all()
    const scenes = new Set()
    for (const row of rows) {
      if (row.scene) scenes.add(row.scene)
      for (const scene of this.parseSpecificScenes(row.specific_scenes)) scenes.add(scene)
    }
    return [...scenes].filter(scene => scene !== '').sort((left, right) => left.localeCompare(right))
  }

  list({ status, q = '', type = '', scene = '', needsVerification = false } = {}) {
    this.cleanup()
    const where = []
    const params = []
    if (STATUSES.includes(status)) {
      where.push('m.status = ?')
      params.push(status)
    }
    if (typeof q === 'string' && q.trim() !== '') {
      const escaped = q.trim().slice(0, 200).replace(/[\\%_]/gu, match => `\\${match}`)
      where.push("m.content LIKE ? ESCAPE '\\'")
      params.push(`%${escaped}%`)
    }
    if (TYPES.includes(type)) {
      where.push('m.type = ?')
      params.push(type)
    }
    if (typeof scene === 'string' && scene.trim() !== '') {
      // A scene filter answers "which memories apply here": general memories
      // apply everywhere, a scene-scoped memory applies to its own scene, and
      // a specific-scope memory applies to each listed scene.
      where.push(`(
        m.scope = 'general'
        OR (m.scope = 'scene' AND m.scene = ?)
        OR (m.scope = 'specific' AND EXISTS (
          SELECT 1 FROM json_each(m.specific_scenes) WHERE json_each.value = ?
        ))
      )`)
      params.push(scene.trim(), scene.trim())
    }
    if (needsVerification) where.push('m.needs_verification = 1')
    const sql = `SELECT ${MEMORY_COLUMNS} FROM memories m
      ${where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY m.weight DESC,
        CASE WHEN m.confidence IS NULL THEN -1 ELSE m.confidence END DESC,
        m.last_modified_at DESC, m.id ASC`
    return this.db.prepare(sql).all(...params).map(row => this.rowToMemory(row))
  }

  get(id) {
    this.cleanup()
    return this.rowToMemory(this.getRow(id))
  }

  cleanup() {
    const now = this.nowDate()
    const nowIso = now.toISOString()
    const rows = this.db
      .prepare('SELECT id, status, confidence, needs_verification, retention, last_confirmed_at, expires_at FROM memories')
      .all()
    const remove = []
    const confident = []
    for (const row of rows) {
      if (row.status === 'temporary') {
        if (row.expires_at && Date.parse(row.expires_at) <= now.getTime()) remove.push(row.id)
        continue
      }
      const next = confidenceAt(row.last_confirmed_at, now, this.config)
      if (row.retention === this.config.naturalRetention && next <= 0) {
        remove.push(row.id)
        continue
      }
      if (next !== row.confidence || (next <= this.config.confidenceVerifyThreshold && row.needs_verification === 0)) {
        confident.push({
          id: row.id,
          confidence: next,
          needs: next <= this.config.confidenceVerifyThreshold ? 1 : row.needs_verification,
        })
      }
    }
    if (remove.length === 0 && confident.length === 0) return { removed: 0, confidenceChanged: 0, flagged: 0 }
    return this.transaction(() => {
      for (const item of confident) {
        this.db
          .prepare('UPDATE memories SET confidence = ?, needs_verification = ? WHERE id = ?')
          .run(item.confidence, item.needs, item.id)
      }
      let removed = 0
      for (const id of remove) {
        removed += Number(this.db.prepare('DELETE FROM memories WHERE id = ?').run(id).changes)
      }
      return {
        removed,
        confidenceChanged: confident.filter(item => item.confidence !== undefined).length,
        flagged: confident.filter(item => item.needs === 1).length,
      }
    })
  }

  createManual(input) {
    this.cleanup()
    const fields = this.validateCreate(input, {
      source: 'manual',
      scene: input.scene,
      defaultScope: 'general',
      defaultWeight: this.config.weightExplicit,
      defaultRetention: this.config.longTermRetention,
    })
    return this.transaction(() => {
      const duplicate = this.findActiveDuplicate(fields)
      if (duplicate) {
        throw new MemoryError(
          'duplicate',
          `相同范围内已存在这条记忆：${duplicate.content}`,
          409,
          { id: duplicate.id, status: duplicate.status },
        )
      }
      return this.rowToMemory(this.insertMemory(fields, {
        status: 'confirmed',
        source: 'manual',
        sourceNote: null,
        retention: fields.retention,
        nowIso: this.nowIso(),
      }))
    })
  }

  /**
   * Explicitly remembered facts and lasting instructions. Repeat calls merge
   * into the same record instead of creating a second copy.
   */
  createConfirmed(input, meta) {
    this.cleanup()
    const fields = this.validateCreate(input, {
      source: meta.source,
      scene: meta.scene,
      defaultScope: 'scene',
      defaultWeight: this.config.weightExplicit,
      defaultRetention: this.config.longTermRetention,
    })
    return this.transaction(() => {
      const duplicate = this.findActiveDuplicate(fields)
      if (duplicate) {
        if (duplicate.status === 'confirmed') {
          const nowIso = this.nowIso()
          const weight = Math.max(duplicate.weight, fields.weight)
          const retention = fields.retention
          const source = normalizeSource(meta.source)
          const sourceNote = sourceNoteOf(meta.sourceNote)
          this.db.prepare(`
            UPDATE memories SET weight = ?, retention = ?, source = ?, source_note = ?,
              last_confirmed_at = ?, confidence = ?, needs_verification = 0,
              last_modified_at = ?, version = version + 1
            WHERE id = ?
          `).run(
            weight,
            retention,
            source,
            sourceNote,
            nowIso,
            this.config.confidenceInitial,
            nowIso,
            duplicate.id,
          )
          return { memory: this.rowToMemory(this.getRow(duplicate.id)), deduplicated: true, promoted: false }
        }
        if (duplicate.relatedMemoryId) {
          const old = this.getRow(duplicate.relatedMemoryId)
          if (old) {
            const nowIso = this.nowIso()
            this.deleteCandidatesFor(old.id, duplicate.id)
            this.db.prepare(`
              UPDATE memories SET content = ?, fact_key = ?, topic = ?, type = ?, scene = ?, scope = ?,
                specific_scenes = ?, sensitive = ?, weight = ?, retention = ?, source = ?, source_note = ?,
                status = 'confirmed', confidence = ?, needs_verification = 0, expires_at = NULL,
                last_confirmed_at = ?, last_modified_at = ?, version = version + 1
              WHERE id = ?
            `).run(
              fields.content,
              fields.factKey,
              fields.topic,
              fields.type,
              fields.scene,
              fields.scope,
              JSON.stringify(fields.specificScenes),
              fields.sensitive ? 1 : 0,
              Math.max(fields.weight, duplicate.weight),
              fields.retention,
              normalizeSource(meta.source),
              sourceNoteOf(meta.sourceNote),
              this.config.confidenceInitial,
              nowIso,
              nowIso,
              old.id,
            )
            this.db.prepare('DELETE FROM memories WHERE id = ?').run(duplicate.id)
            return { memory: this.rowToMemory(this.getRow(old.id)), deduplicated: true, promoted: true }
          }
        }
        const nowIso = this.nowIso()
        this.db.prepare(`
          UPDATE memories SET content = ?, fact_key = ?, topic = ?, type = ?, scene = ?, scope = ?,
            specific_scenes = ?, sensitive = ?, weight = ?, retention = ?, source = ?, source_note = ?,
            status = 'confirmed', confidence = ?, needs_verification = 0, expires_at = NULL,
            last_confirmed_at = ?, last_modified_at = ?, version = version + 1
          WHERE id = ?
        `).run(
          fields.content,
          fields.factKey,
          fields.topic,
          fields.type,
          fields.scene,
          fields.scope,
          JSON.stringify(fields.specificScenes),
          fields.sensitive ? 1 : 0,
          Math.max(fields.weight, duplicate.weight),
          fields.retention,
          normalizeSource(meta.source),
          sourceNoteOf(meta.sourceNote),
          this.config.confidenceInitial,
          nowIso,
          nowIso,
          duplicate.id,
        )
        return { memory: this.rowToMemory(this.getRow(duplicate.id)), deduplicated: true, promoted: true }
      }
      return {
        memory: this.rowToMemory(this.insertMemory(fields, {
          status: 'confirmed',
          source: normalizeSource(meta.source),
          sourceNote: sourceNoteOf(meta.sourceNote),
          retention: fields.retention,
          nowIso: this.nowIso(),
        })),
        deduplicated: false,
        promoted: false,
      }
    })
  }

  createTemporary(input, meta) {
    this.cleanup()
    const fields = this.validateCreate(input, {
      source: meta.source,
      scene: meta.scene,
      defaultScope: 'scene',
      defaultWeight: meta.defaultWeight ?? this.config.weightDefault,
      defaultRetention: meta.defaultRetention ?? this.config.naturalRetention,
    })
    return this.transaction(() => {
      const duplicate = this.findActiveDuplicate(fields)
      if (duplicate) return { memory: duplicate, deduplicated: true }
      const nowIso = this.nowIso()
      if (meta.relatedMemoryId) {
        const related = this.getRow(meta.relatedMemoryId)
        if (!related) throw new MemoryError('related-not-found', '要关联的记忆不存在', 404)
        if (related.status !== 'confirmed') {
          throw new MemoryError('related-not-confirmed', '只能关联一条已确认记忆')
        }
        this.db.prepare(`
          UPDATE memories SET needs_verification = 1, last_modified_at = ?, version = version + 1
          WHERE id = ?
        `).run(nowIso, related.id)
      }
      const memory = this.rowToMemory(this.insertMemory(fields, {
        status: 'temporary',
        source: normalizeSource(meta.source),
        sourceNote: sourceNoteOf(meta.sourceNote),
        retention: fields.retention,
        relatedMemoryId: meta.relatedMemoryId ?? null,
        nowIso,
        expiresAt: addDays(nowIso, this.config.temporaryTtlDays),
      }))
      return { memory, deduplicated: false }
    })
  }

  insertMemory(fields, meta) {
    const id = `mem_${randomUUID().replaceAll('-', '')}`
    const nowIso = meta.nowIso
    const status = meta.status
    const confidence = status === 'confirmed' ? this.config.confidenceInitial : null
    this.db.prepare(`
      INSERT INTO memories (
        id, type, content, fact_key, topic, scene, scope, specific_scenes, sensitive,
        weight, confidence, status, needs_verification, retention, source, source_note,
        related_memory_id, created_at, last_confirmed_at, last_accessed_at, last_modified_at,
        expires_at, access_count, version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, 0, 1)
    `).run(
      id,
      fields.type,
      fields.content,
      fields.factKey,
      fields.topic,
      fields.scene,
      fields.scope,
      JSON.stringify(fields.specificScenes),
      fields.sensitive ? 1 : 0,
      fields.weight,
      confidence,
      status,
      0,
      meta.retention,
      meta.source,
      meta.sourceNote,
      meta.relatedMemoryId ?? null,
      nowIso,
      status === 'confirmed' ? nowIso : null,
      nowIso,
      meta.expiresAt ?? null,
    )
    return this.getRow(id)
  }

  deleteCandidatesFor(relatedId, exceptId = '') {
    if (exceptId) {
      this.db.prepare('DELETE FROM memories WHERE related_memory_id = ? AND id <> ?').run(relatedId, exceptId)
    } else {
      this.db.prepare('DELETE FROM memories WHERE related_memory_id = ?').run(relatedId)
    }
  }

  update(id, expectedVersion, patch, meta = {}) {
    this.cleanup()
    return this.transaction(() => {
      const row = this.getRow(id)
      if (!row) throw new MemoryError('not-found', '这条记忆不存在或已被删除', 404)
      if (expectedVersion !== undefined && row.version !== expectedVersion) {
        throw new MemoryError('version-conflict', '这条记忆已被更新，请刷新后重试', 409, {
          id,
          currentVersion: row.version,
        })
      }
      const current = this.rowToMemory(row)
      const fields = this.resolvePatch(current, patch)
      const duplicate = this.findActiveDuplicate(fields, id)
      if (duplicate) {
        throw new MemoryError('duplicate', `相同范围内已存在这条记忆：${duplicate.content}`, 409, {
          id: duplicate.id,
          status: duplicate.status,
        })
      }
      const contentChanged = fields.content !== current.content
      const nowIso = this.nowIso()
      const correctionNote = Object.prototype.hasOwnProperty.call(meta, 'sourceNote')
        ? sourceNoteOf(meta.sourceNote)
        : current.sourceNote
      if (current.status === 'confirmed') {
        const corrected = contentChanged
        this.db.prepare(`
          UPDATE memories SET content = ?, fact_key = ?, topic = ?, type = ?, scene = ?, scope = ?,
            specific_scenes = ?, sensitive = ?, weight = ?, retention = ?, needs_verification = ?,
            source = CASE WHEN ? = 1 THEN ? ELSE source END,
            source_note = CASE WHEN ? = 1 THEN ? ELSE source_note END,
            last_confirmed_at = CASE WHEN ? = 1 THEN ? ELSE last_confirmed_at END,
            confidence = CASE WHEN ? = 1 THEN ? ELSE confidence END,
            last_modified_at = ?, version = version + 1
          WHERE id = ?
        `).run(
          fields.content,
          fields.factKey,
          fields.topic,
          fields.type,
          fields.scene,
          fields.scope,
          JSON.stringify(fields.specificScenes),
          fields.sensitive ? 1 : 0,
          fields.weight,
          fields.retention,
          corrected ? 0 : (fields.needsVerification ? 1 : 0),
          corrected ? 1 : 0,
          normalizeSource(meta.correctionSource ?? current.source),
          corrected ? 1 : 0,
          correctionNote,
          corrected ? 1 : 0,
          nowIso,
          corrected ? 1 : 0,
          this.config.confidenceInitial,
          nowIso,
          id,
        )
        if (corrected) this.deleteCandidatesFor(id)
      } else {
        this.db.prepare(`
          UPDATE memories SET content = ?, fact_key = ?, topic = ?, type = ?, scene = ?, scope = ?,
            specific_scenes = ?, sensitive = ?, weight = ?, retention = ?, needs_verification = ?,
            last_modified_at = ?, version = version + 1
          WHERE id = ?
        `).run(
          fields.content,
          fields.factKey,
          fields.topic,
          fields.type,
          fields.scene,
          fields.scope,
          JSON.stringify(fields.specificScenes),
          fields.sensitive ? 1 : 0,
          fields.weight,
          fields.retention,
          fields.needsVerification ? 1 : 0,
          nowIso,
          id,
        )
      }
      return this.rowToMemory(this.getRow(id))
    })
  }

  confirm(id, expectedVersion, patch = {}, meta = {}) {
    this.cleanup()
    return this.transaction(() => {
      const row = this.getRow(id)
      if (!row) throw new MemoryError('not-found', '这条记忆不存在或已被删除', 404)
      if (row.status !== 'temporary') {
        throw new MemoryError('not-temporary', '只有临时观察可以确认', 409)
      }
      if (expectedVersion !== undefined && row.version !== expectedVersion) {
        throw new MemoryError('version-conflict', '这条记忆已被更新，请刷新后重试', 409, {
          id,
          currentVersion: row.version,
        })
      }
      const current = this.rowToMemory(row)
      const fields = this.resolvePatch(current, patch)
      const nowIso = this.nowIso()
      if (current.relatedMemoryId) {
        const old = this.getRow(current.relatedMemoryId)
        if (!old) throw new MemoryError('related-not-found', '关联的旧记忆不存在', 404)
        const duplicate = this.findActiveDuplicate(fields, old.id)
        if (duplicate && duplicate.id !== id) {
          throw new MemoryError('duplicate', `相同范围内已存在这条记忆：${duplicate.content}`, 409, {
            id: duplicate.id,
            status: duplicate.status,
          })
        }
        this.deleteCandidatesFor(old.id, id)
        this.db.prepare(`
          UPDATE memories SET content = ?, fact_key = ?, topic = ?, type = ?, scene = ?, scope = ?,
            specific_scenes = ?, sensitive = ?, weight = ?, retention = ?, source = ?, source_note = ?,
            status = 'confirmed', confidence = ?, needs_verification = 0, expires_at = NULL,
            last_confirmed_at = ?, last_modified_at = ?, version = version + 1
          WHERE id = ?
        `).run(
          fields.content,
          fields.factKey,
          fields.topic,
          fields.type,
          fields.scene,
          fields.scope,
          JSON.stringify(fields.specificScenes),
          fields.sensitive ? 1 : 0,
          fields.weight,
          fields.retention,
          normalizeSource(meta.source ?? current.source),
          sourceNoteOf(meta.sourceNote) ?? current.sourceNote,
          this.config.confidenceInitial,
          nowIso,
          nowIso,
          old.id,
        )
        this.db.prepare('DELETE FROM memories WHERE id = ?').run(id)
        return { memory: this.rowToMemory(this.getRow(old.id)), replaced: true, originalId: old.id }
      }
      const duplicate = this.findActiveDuplicate(fields, id)
      if (duplicate) {
        const source = normalizeSource(meta.source ?? current.source)
        this.db.prepare(`
          UPDATE memories SET weight = MAX(weight, ?), retention = ?, source = ?, source_note = ?,
            last_confirmed_at = ?, confidence = ?, needs_verification = 0, last_modified_at = ?,
            version = version + 1
          WHERE id = ?
        `).run(
          fields.weight,
          fields.retention,
          source,
          sourceNoteOf(meta.sourceNote) ?? current.sourceNote,
          nowIso,
          this.config.confidenceInitial,
          nowIso,
          duplicate.id,
        )
        this.db.prepare('DELETE FROM memories WHERE id = ?').run(id)
        return { memory: this.rowToMemory(this.getRow(duplicate.id)), replaced: false, merged: true }
      }
      this.db.prepare(`
        UPDATE memories SET content = ?, fact_key = ?, topic = ?, type = ?, scene = ?, scope = ?,
          specific_scenes = ?, sensitive = ?, weight = ?, retention = ?, source = ?, source_note = ?,
          status = 'confirmed', confidence = ?, needs_verification = 0, expires_at = NULL,
          last_confirmed_at = ?, last_modified_at = ?, version = version + 1
        WHERE id = ?
      `).run(
        fields.content,
        fields.factKey,
        fields.topic,
        fields.type,
        fields.scene,
        fields.scope,
        JSON.stringify(fields.specificScenes),
        fields.sensitive ? 1 : 0,
        fields.weight,
        fields.retention,
        normalizeSource(meta.source ?? current.source),
        sourceNoteOf(meta.sourceNote) ?? current.sourceNote,
        this.config.confidenceInitial,
        nowIso,
        nowIso,
        id,
      )
      return { memory: this.rowToMemory(this.getRow(id)), replaced: false, merged: false }
    })
  }

  verify(id, expectedVersion) {
    this.cleanup()
    return this.transaction(() => {
      const row = this.getRow(id)
      if (!row) throw new MemoryError('not-found', '这条记忆不存在或已被删除', 404)
      if (row.status !== 'confirmed') throw new MemoryError('not-confirmed', '只有已确认记忆可以确认仍有效', 409)
      if (expectedVersion !== undefined && row.version !== expectedVersion) {
        throw new MemoryError('version-conflict', '这条记忆已被更新，请刷新后重试', 409, {
          id,
          currentVersion: row.version,
        })
      }
      const nowIso = this.nowIso()
      this.db.prepare(`
        UPDATE memories SET confidence = ?, needs_verification = 0, last_confirmed_at = ?,
          last_modified_at = ?, version = version + 1
        WHERE id = ?
      `).run(this.config.confidenceInitial, nowIso, nowIso, id)
      return this.rowToMemory(this.getRow(id))
    })
  }

  markUncertain(id, expectedVersion) {
    this.cleanup()
    return this.transaction(() => {
      const row = this.getRow(id)
      if (!row) throw new MemoryError('not-found', '这条记忆不存在或已被删除', 404)
      if (row.status !== 'confirmed') throw new MemoryError('not-confirmed', '只有已确认记忆可以标为待核实', 409)
      if (expectedVersion !== undefined && row.version !== expectedVersion) {
        throw new MemoryError('version-conflict', '这条记忆已被更新，请刷新后重试', 409, {
          id,
          currentVersion: row.version,
        })
      }
      const nowIso = this.nowIso()
      this.db.prepare(`
        UPDATE memories SET needs_verification = 1, last_modified_at = ?, version = version + 1 WHERE id = ?
      `).run(nowIso, id)
      return this.rowToMemory(this.getRow(id))
    })
  }

  delete(id, expectedVersion) {
    this.cleanup()
    return this.transaction(() => {
      const row = this.getRow(id)
      if (!row) throw new MemoryError('not-found', '这条记忆不存在或已被删除', 404)
      if (expectedVersion !== undefined && row.version !== expectedVersion) {
        throw new MemoryError('version-conflict', '这条记忆已被更新，请刷新后重试', 409, {
          id,
          currentVersion: row.version,
        })
      }
      const relatedCandidates = Number(
        this.db.prepare('SELECT COUNT(*) AS count FROM memories WHERE related_memory_id = ?').get(id).count,
      )
      const memory = this.rowToMemory(row)
      this.db.prepare('DELETE FROM memories WHERE id = ?').run(id)
      return { deleted: true, relatedCandidates, memory }
    })
  }

  adjustWeight(id, delta, eventKey) {
    this.cleanup()
    if (!Number.isSafeInteger(delta) || delta === 0 || Math.abs(delta) > this.config.weightDeltaMax) {
      throw new MemoryError('invalid-weight-delta', `每次权重调整最多增减 ${this.config.weightDeltaMax}`)
    }
    if (typeof eventKey !== 'string' || eventKey === '') throw new MemoryError('missing-event', '缺少事件标识')
    return this.transaction(() => {
      const row = this.getRow(id)
      if (!row) throw new MemoryError('not-found', '这条记忆不存在或已被删除', 404)
      const seen = this.db
        .prepare('SELECT 1 AS seen FROM memory_weight_adjustments WHERE memory_id = ? AND event_key = ?')
        .get(id, eventKey)
      if (seen) {
        return { memory: this.rowToMemory(row), applied: false, duplicate: true, delta: 0 }
      }
      const nowIso = this.nowIso()
      const weight = Math.max(0, Math.min(100, row.weight + delta))
      this.db
        .prepare('INSERT INTO memory_weight_adjustments (memory_id, event_key, delta, created_at) VALUES (?, ?, ?, ?)')
        .run(id, eventKey, delta, nowIso)
      this.db
        .prepare('UPDATE memories SET weight = ?, last_modified_at = ?, version = version + 1 WHERE id = ?')
        .run(weight, nowIso, id)
      return {
        memory: this.rowToMemory(this.getRow(id)),
        applied: true,
        duplicate: false,
        delta,
      }
    })
  }

  noteAccessed(ids) {
    if (!Array.isArray(ids) || ids.length === 0) return
    const nowIso = this.nowIso()
    const statement = this.db.prepare(`
      UPDATE memories SET last_accessed_at = ?, access_count = access_count + 1 WHERE id = ?
    `)
    this.transaction(() => {
      for (const id of new Set(ids)) statement.run(nowIso, id)
    })
  }
}
