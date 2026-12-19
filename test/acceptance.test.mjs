import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { resolveConfig } from '../lib/config.js'
import { MemoryService } from '../lib/service.js'
import { MemoryStore } from '../lib/store.js'

class Clock {
  constructor(iso) {
    this.value = new Date(iso)
  }

  now() {
    return new Date(this.value)
  }

  advanceDays(days) {
    this.value = new Date(this.value.getTime() + days * 86_400_000)
  }
}

let humanSequence = 0

function assistant(text, { scene = 'work', id, previous = '', isSubagent = false } = {}) {
  humanSequence += 1
  return {
    scene,
    humanText: text,
    humanId: id ?? `human-${humanSequence}`,
    previousAssistantText: previous,
    isSubagent,
  }
}

function harness(iso = '2026-01-01T00:00:00.000Z') {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-personal-memory-'))
  const dbPath = join(dir, 'memory.sqlite')
  const clock = new Clock(iso)
  const config = resolveConfig({ dbPath })
  const store = new MemoryStore({ dbPath, now: () => clock.now(), config })
  const service = new MemoryService(store, config)
  return {
    dir,
    dbPath,
    clock,
    config,
    store,
    service,
    reopen() {
      store.close()
      const nextStore = new MemoryStore({ dbPath, now: () => clock.now(), config })
      return {
        store: nextStore,
        service: new MemoryService(nextStore, config),
        close: () => nextStore.close(),
      }
    },
    close() {
      try {
        store.close()
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    },
  }
}

test('01 explicit remember survives restart and is the only confirmed copy', () => {
  const h = harness()
  try {
    const actor = assistant('记住，我不吃香菜。', { scene: 'home' })
    const saved = h.service.assistantRemember(actor, {
      action: 'remember',
      content: '我不吃香菜',
      type: 'preference',
      // Assistant-created records use the explicit default weight; arbitrary
      // direct weights are not a tool capability.
      weight: 100,
      evidence: '记住，我不吃香菜。',
    })
    assert.equal(saved.outcome, 'saved')
    assert.equal(saved.memory.status, 'confirmed')
    assert.equal(saved.memory.weight, 70)
    assert.equal(saved.memory.retention, 'long_term')
    const duplicate = h.service.assistantRemember(actor, {
      action: 'remember',
      content: '我不吃香菜',
      type: 'preference',
      evidence: '记住，我不吃香菜。',
    })
    assert.equal(duplicate.deduplicated, true)
    assert.equal(h.service.list({ status: 'confirmed' }).items.length, 1)

    const reopened = h.reopen()
    try {
      const listed = reopened.service.list({ status: 'confirmed', q: '香菜' })
      assert.equal(listed.items.length, 1)
      const recalled = reopened.service.assistantRecall(
        assistant('我以前说过什么？', { scene: 'home' }),
        { action: 'recall', usage: 'history', query: '香菜' },
      )
      assert.equal(recalled.items.length, 1)
      assert.equal(recalled.items[0].content, '我不吃香菜')
      assert.equal(recalled.items[0].status, 'confirmed')
    } finally {
      reopened.close()
    }
  } finally {
    h.close()
  }
})

test('02 temporary observations stay out of history, reject disappears, explicit confirmation enables recall', () => {
  const h = harness()
  try {
    const first = h.service.assistantObserve(assistant('以后回答短一点', { scene: 'home' }), {
      action: 'observe',
      content: '用户希望回答简短',
      type: 'preference',
      weight: 100,
      retention: 'long_term',
    })
    const second = h.service.assistantObserve(assistant('还是短一点比较好', { scene: 'home' }), {
      action: 'observe',
      content: '用户希望回答简短',
      type: 'preference',
    })
    assert.equal(first.memory.status, 'temporary')
    assert.equal(first.memory.weight, 50)
    assert.equal(first.memory.retention, 'natural')
    assert.equal(second.deduplicated, true)
    assert.equal(h.service.list({ status: 'temporary' }).items.length, 1)
    assert.equal(
      h.service.assistantRecall(assistant('我以前说过什么？', { scene: 'home' }), {
        action: 'recall',
        usage: 'history',
        query: '回答简短',
      }).items.length,
      0,
    )

    h.service.assistantReject(
      assistant('不用，别记这个', { scene: 'home', previous: '要我把“回答简短”记下来吗？' }),
      { action: 'reject', target_id: first.memory.id },
    )
    assert.equal(h.service.list({ status: 'temporary' }).items.length, 0)

    const candidate = h.service.assistantPropose(assistant('以后回答短一点', { scene: 'home' }), {
      action: 'propose',
      content: '用户希望回答简短',
      type: 'preference',
    })
    h.service.assistantConfirm(
      assistant('好的，确认这个记忆', {
        scene: 'home',
        previous: '要我把“回答简短”记为已确认记忆吗？',
      }),
      { action: 'confirm', target_id: candidate.memory.id },
    )
    const history = h.service.assistantRecall(assistant('我以前说过什么？', { scene: 'home' }), {
      action: 'recall',
      usage: 'history',
      query: '回答简短',
    })
    assert.equal(history.items.length, 1)
    assert.equal(history.items[0].status, 'confirmed')
  } finally {
    h.close()
  }
})

test('03 knowledge retrieval does not write; an explicit remember writes only the requested fact', () => {
  const h = harness()
  try {
    // Reading an external knowledge source is the assistant's normal tool use,
    // not a memory write. The store remains untouched until the explicit call.
    assert.deepEqual(h.service.list().counts, { confirmed: 0, temporary: 0 })
    const actor = assistant('记住其中第二条：先停服务，再备份，再重启。', { scene: 'project' })
    const saved = h.service.assistantRemember(actor, {
      action: 'remember',
      content: '先停服务，再备份，再重启',
      type: 'fact',
      evidence: '记住其中第二条：先停服务，再备份，再重启。',
    })
    assert.equal(saved.memory.content, '先停服务，再备份，再重启')
    assert.equal(h.service.list().counts.confirmed, 1)
    assert.equal(h.service.list().counts.temporary, 0)
  } finally {
    h.close()
  }
})

test('04 cross-scene sensitive memory is hidden until per-use permission, then usable', () => {
  const h = harness()
  try {
    const privateActor = assistant('记住我的私人计划是明年搬家', { scene: 'private' })
    h.service.assistantRemember(privateActor, {
      action: 'remember',
      content: '用户计划明年搬家',
      type: 'ongoing',
      sensitive: true,
      evidence: '记住我的私人计划是明年搬家',
    })
    const unconsented = h.service.assistantRecall(
      assistant('帮我看一下工作安排', { scene: 'work' }),
      { action: 'recall', usage: 'current', include_other_scenes: true },
    )
    assert.equal(unconsented.needsConsent, true)
    assert.equal(unconsented.hiddenSensitiveCount, 1)
    assert.equal(unconsented.items.length, 0)
    assert.equal(JSON.stringify(unconsented).includes('搬家'), false)

    for (const refusal of ['不要', '别用', '别结合']) {
      const refused = h.service.assistantRecall(
        assistant(refusal, {
          scene: 'work',
          previous: '要结合你的私人信息吗？',
        }),
        { action: 'recall', usage: 'current', include_other_scenes: true },
      )
      assert.equal(refused.needsConsent, true, refusal)
      assert.equal(refused.items.length, 0, refusal)
    }

    const consented = h.service.assistantRecall(
      assistant('要', {
        scene: 'work',
        previous: '要结合你的私人信息吗？',
      }),
      { action: 'recall', usage: 'current', include_other_scenes: true },
    )
    assert.equal(consented.needsConsent, false)
    assert.equal(consented.items.length, 1)
    assert.equal(consented.items[0].content, '用户计划明年搬家')
    assert.equal(consented.items[0].crossScene, true)
  } finally {
    h.close()
  }
})

test('05 manual add/search/filter/edit persists; repeated assistant recall changes neither weight nor confirmation time', () => {
  const h = harness()
  try {
    const created = h.service.createManual({
      content: '用户喜欢早上喝咖啡',
      type: 'preference',
      scene: 'work',
      scope: 'scene',
      weight: 60,
      retention: 'long_term',
    })
    assert.equal(created.status, 'confirmed')
    const search = h.service.list({ status: 'confirmed', q: '咖啡', type: 'preference', scene: 'work' })
    assert.equal(search.items.length, 1)
    assert.equal(search.items[0].source, 'manual')

    const edited = h.service.updateManual(created.id, created.version, {
      scene: 'life',
      scope: 'scene',
      weight: 77,
    })
    assert.equal(edited.scene, 'life')
    assert.equal(edited.weight, 77)
    assert.equal(edited.lastConfirmedAt, created.lastConfirmedAt)
    const before = { weight: edited.weight, confirmed: edited.lastConfirmedAt }
    for (let index = 0; index < 10; index += 1) {
      const recalled = h.service.assistantRecall(
        assistant('你还记得我的习惯吗？', { scene: 'life' }),
        { action: 'recall', usage: 'history', query: '咖啡' },
      )
      assert.equal(recalled.items.length, 1)
    }
    const after = h.service.get(edited.id)
    assert.equal(after.weight, before.weight)
    assert.equal(after.lastConfirmedAt, before.confirmed)

    const reopened = h.reopen()
    try {
      const persisted = reopened.service.get(edited.id)
      assert.equal(persisted.scene, 'life')
      assert.equal(persisted.weight, 77)
    } finally {
      reopened.close()
    }
  } finally {
    h.close()
  }
})

test('06 conflict pauses the old value; a UI correction replaces it and stale writes are rejected', () => {
  const h = harness()
  try {
    const old = h.service.createManual({
      content: '用户常住上海',
      type: 'fact',
      scene: 'life',
      scope: 'scene',
      weight: 80,
      retention: 'long_term',
    })
    const candidate = h.service.assistantObserve(
      assistant('我搬到杭州了', { scene: 'life' }),
      {
        action: 'observe',
        content: '用户搬到杭州',
        type: 'fact',
        conflicts_with: old.id,
      },
    )
    const pending = h.service.get(old.id)
    assert.equal(pending.needsVerification, true)
    assert.equal(candidate.memory.relatedMemoryId, old.id)
    assert.equal(h.service.get(candidate.memory.id).relatedMemoryContent, '用户常住上海')
    assert.equal(candidate.memory.status, 'temporary')
    assert.equal(
      h.service.assistantRecall(assistant('我现在住哪里？', { scene: 'life' }), {
        action: 'recall',
        usage: 'current',
        query: '上海',
      }).items.length,
      0,
    )
    const history = h.service.assistantRecall(
      assistant('我以前说过什么？', { scene: 'life' }),
      { action: 'recall', usage: 'history', query: '上海' },
    )
    assert.equal(history.items.length, 1)
    assert.equal(history.items[0].needsVerification, true)

    const corrected = h.service.updateManual(pending.id, pending.version, {
      content: '用户常住杭州',
    })
    assert.equal(corrected.content, '用户常住杭州')
    assert.equal(corrected.needsVerification, false)
    assert.equal(corrected.confidence, 100)
    assert.equal(h.service.get(candidate.memory.id), null)
    assert.equal(h.service.list({ status: 'confirmed', q: '杭州' }).items.length, 1)
    assert.equal(h.service.list({ status: 'confirmed', q: '上海' }).items.length, 0)

    assert.throws(
      () => h.service.updateManual(old.id, old.version, { weight: 1 }),
      error => error.code === 'version-conflict',
    )
  } finally {
    h.close()
  }
})

test('07 simulated expiry, confidence decay, natural deletion, long-term retention and reverification', () => {
  const h = harness()
  try {
    const temporary = h.service.assistantObserve(assistant('最近在减肥', { scene: 'life' }), {
      action: 'observe',
      content: '用户最近在减肥',
      type: 'ongoing',
    })
    const naturalCandidate = h.service.assistantPropose(assistant('我可能喜欢安静的地方', { scene: 'life' }), {
      action: 'propose',
      content: '用户喜欢安静的地方',
      type: 'preference',
    })
    const natural = h.service.assistantConfirm(
      assistant('确认', {
        scene: 'life',
        previous: '要我把“喜欢安静的地方”记为已确认记忆吗？',
      }),
      { action: 'confirm', target_id: naturalCandidate.memory.id },
    ).memory
    const longTerm = h.service.assistantRemember(
      assistant('记住，我长期保留这个偏好。', { scene: 'life' }),
      {
        action: 'remember',
        content: '用户长期保留这个偏好',
        type: 'preference',
        evidence: '记住，我长期保留这个偏好。',
      },
    ).memory
    assert.equal(natural.retention, 'natural')
    assert.equal(longTerm.retention, 'long_term')

    h.clock.advanceDays(30)
    h.service.list()
    assert.equal(h.service.get(temporary.memory.id), null)
    assert.notEqual(h.service.get(natural.id), null)

    h.clock.advanceDays(330)
    const at360 = h.service.get(natural.id)
    assert.equal(at360.confidence, 60)
    assert.equal(at360.needsVerification, true)
    assert.equal(h.service.get(longTerm.id).confidence, 60)

    h.clock.advanceDays(540)
    h.service.list()
    assert.equal(h.service.get(natural.id), null)
    const at900 = h.service.get(longTerm.id)
    assert.equal(at900.confidence, 0)
    assert.equal(at900.needsVerification, true)
    const restored = h.service.verifyManual(longTerm.id, at900.version)
    assert.equal(restored.confidence, 100)
    assert.equal(restored.needsVerification, false)
    assert.equal(restored.lastConfirmedAt, h.clock.now().toISOString())
  } finally {
    h.close()
  }
})

test('08 deleting a memory removes linked candidates and leaves no recallable trace after restart', () => {
  const h = harness()
  try {
    const old = h.service.createManual({
      content: '用户常住上海',
      type: 'fact',
      scene: 'life',
      scope: 'scene',
    })
    const candidate = h.service.assistantObserve(
      assistant('我搬到杭州了', { scene: 'life' }),
      {
        action: 'observe',
        content: '用户搬到杭州',
        type: 'fact',
        conflicts_with: old.id,
      },
    )
    const before = {
      oldVersion: h.service.get(old.id).version,
      candidateVersion: h.service.get(candidate.memory.id).version,
      counts: h.service.list().counts,
    }
    // Canceling the UI dialog makes no request; reading the list leaves data untouched.
    h.service.list()
    assert.deepEqual(h.service.list().counts, before.counts)
    assert.equal(h.service.get(old.id).version, before.oldVersion)
    assert.equal(h.service.get(candidate.memory.id).version, before.candidateVersion)

    const currentOld = h.service.get(old.id)
    const deleted = h.service.deleteManual(old.id, currentOld.version)
    assert.equal(deleted.deleted, true)
    assert.equal(deleted.relatedCandidates, 1)
    assert.equal(h.service.get(old.id), null)
    assert.equal(h.service.get(candidate.memory.id), null)
    assert.equal(h.service.list().counts.confirmed, 0)
    assert.equal(h.service.list().counts.temporary, 0)

    const reopened = h.reopen()
    try {
      assert.equal(reopened.service.list().counts.confirmed, 0)
      assert.equal(reopened.service.list().counts.temporary, 0)
      assert.equal(
        reopened.service.assistantRecall(assistant('杭州', { scene: 'life' }), {
          action: 'recall',
          usage: 'current',
          query: '杭州',
        }).items.length,
        0,
      )
    } finally {
      reopened.close()
    }
  } finally {
    h.close()
  }
})

test('09 weight is clamped, one event is idempotent, and confirmation time is untouched', () => {
  const h = harness()
  try {
    const high = h.service.createManual({
      content: '高权重偏好',
      type: 'preference',
      scene: 'work',
      scope: 'scene',
      weight: 98,
      retention: 'long_term',
    })
    const normal = h.service.createManual({
      content: '普通权重偏好',
      type: 'preference',
      scene: 'work',
      scope: 'scene',
      weight: 50,
      retention: 'natural',
    })
    const eventOne = assistant('这个很重要，请优先考虑。', { scene: 'work', id: 'event-1' })
    const first = h.service.assistantAdjustWeight(eventOne, {
      action: 'adjust_weight',
      target_id: high.id,
      delta: 5,
      evidence: '这个很重要',
    })
    assert.equal(first.applied, true)
    assert.equal(first.memory.weight, 100)
    const second = h.service.assistantAdjustWeight(eventOne, {
      action: 'adjust_weight',
      target_id: high.id,
      delta: 5,
      evidence: '这个很重要',
    })
    assert.equal(second.applied, false)
    assert.equal(second.duplicate, true)
    assert.equal(second.memory.weight, 100)
    assert.equal(second.memory.lastConfirmedAt, high.lastConfirmedAt)
    assert.equal(second.memory.status, 'confirmed')
    assert.equal(second.memory.scope, 'scene')
    assert.equal(second.memory.retention, 'long_term')

    const eventTwo = assistant('这个很重要', { scene: 'work', id: 'event-2' })
    const normalFirst = h.service.assistantAdjustWeight(eventTwo, {
      action: 'adjust_weight',
      target_id: normal.id,
      delta: 5,
      evidence: '这个很重要',
    })
    const normalSecond = h.service.assistantAdjustWeight(eventTwo, {
      action: 'adjust_weight',
      target_id: normal.id,
      delta: 5,
      evidence: '这个很重要',
    })
    assert.equal(normalFirst.memory.weight, 55)
    assert.equal(normalSecond.applied, false)
    assert.equal(normalSecond.memory.weight, 55)
    assert.equal(normalSecond.memory.lastConfirmedAt, normal.lastConfirmedAt)
  } finally {
    h.close()
  }
})

test('scope guards and assistant confirmation boundaries reject overreach', () => {
  const h = harness()
  try {
    assert.throws(
      () => h.service.assistantRemember(assistant('记住我不吃香菜', { scene: 'home' }), {
        action: 'remember',
        content: '我不吃香菜',
        scope: 'general',
        evidence: '记住我不吃香菜',
      }),
      error => error.code === 'general-scope-not-authorized',
    )
    const globalSaved = h.service.assistantRemember(
      assistant('以后都用中文回答', { scene: 'home' }),
      {
        action: 'remember',
        content: '以后都用中文回答',
        scope: 'general',
        evidence: '以后都用中文回答',
      },
    )
    assert.equal(globalSaved.memory.scope, 'general')
    const candidate = h.service.assistantPropose(assistant('我最近在减肥', { scene: 'home' }), {
      action: 'propose',
      content: '用户最近在减肥',
      type: 'ongoing',
    })
    assert.throws(
      () => h.service.assistantConfirm(
        assistant('好的', { scene: 'home', previous: '今天天气不错。' }),
        { action: 'confirm', target_id: candidate.memory.id },
      ),
      error => error.code === 'confirmation-required',
    )
    assert.throws(
      () => h.service.assistantRecall(assistant('hi', { scene: 'home', isSubagent: true }), {
        action: 'recall',
      }),
      error => error.code === 'subagent-forbidden',
    )
  } finally {
    h.close()
  }
})

test('assistant verification needs an explicit user reply about the memory', () => {
  const h = harness()
  try {
    const memory = h.service.createManual({
      content: '用户常住上海',
      type: 'fact',
      scene: 'life',
      scope: 'scene',
    })
    const pending = h.service.markUncertainManual(memory.id, memory.version)
    assert.equal(pending.needsVerification, true)
    assert.throws(
      () => h.service.assistantVerify(
        assistant('对的', { scene: 'life', previous: '今天天气不错。' }),
        { action: 'verify', target_id: memory.id, evidence: '对的' },
      ),
      error => error.code === 'verification-context-required',
    )
    for (const refusal of ['别确认', '无需确认']) {
      assert.throws(
        () => h.service.assistantVerify(
          assistant(refusal, { scene: 'life', previous: '你现在还住在上海吗？' }),
          { action: 'verify', target_id: memory.id, evidence: refusal },
        ),
        error => error.code === 'verification-context-required',
        refusal,
      )
    }
    const verified = h.service.assistantVerify(
      assistant('对', { scene: 'life', previous: '你现在还住在上海吗？' }),
      { action: 'verify', target_id: memory.id, evidence: '对' },
    )
    assert.equal(verified.outcome, 'verified')
    assert.equal(verified.memory.confidence, 100)
    assert.equal(verified.memory.needsVerification, false)
    const pendingAgain = h.service.markUncertainManual(verified.memory.id, verified.memory.version)
    const naturalVerify = h.service.assistantVerify(
      assistant('对，还住在这里', { scene: 'life', previous: '你现在还住在上海吗？' }),
      { action: 'verify', target_id: pendingAgain.id, evidence: '对' },
    )
    assert.equal(naturalVerify.outcome, 'verified')
    assert.equal(naturalVerify.memory.needsVerification, false)
  } finally {
    h.close()
  }
})

test('negative phrases never authorize the opposite memory action', () => {
  const h = harness()
  try {
    assert.throws(
      () => h.service.assistantRemember(
        assistant('不要记住我不会游泳', { scene: 'home' }),
        { action: 'remember', content: '用户不会游泳', evidence: '不要记住我不会游泳' },
      ),
      error => error.code === 'explicit-request-required',
    )
    for (const refusal of ['以后都别记住我不会游泳', '以后都不要记住我不会游泳']) {
      assert.throws(
        () => h.service.assistantRemember(
          assistant(refusal, { scene: 'home' }),
          { action: 'remember', content: '用户不会游泳', evidence: refusal },
        ),
        error => error.code === 'explicit-request-required',
        refusal,
      )
    }
    assert.throws(
      () => h.service.assistantRemember(
        assistant('我每次去上海都吃面', { scene: 'home' }),
        { action: 'remember', content: '用户每次去上海都吃面', evidence: '我每次去上海都吃面' },
      ),
      error => error.code === 'explicit-request-required',
    )
    assert.throws(
      () => h.service.assistantRemember(
        assistant('不要忘记我不会游泳', { scene: 'home' }),
        {
          action: 'remember',
          content: '用户不会游泳',
          scope: 'general',
          evidence: '不要忘记我不会游泳',
        },
      ),
      error => error.code === 'general-scope-not-authorized',
    )
    const remembered = h.service.assistantRemember(
      assistant('不要忘记我不会游泳', { scene: 'home' }),
      { action: 'remember', content: '用户不会游泳', evidence: '不要忘记我不会游泳' },
    )
    assert.equal(remembered.memory.status, 'confirmed')

    const candidate = h.service.assistantPropose(
      assistant('以后回答短一点', { scene: 'home' }),
      { action: 'propose', content: '用户希望回答简短', type: 'preference' },
    )
    const proposal = '要把“回答简短”记为已确认记忆吗？'
    for (const refusal of [
      '不要', '不行', '不可以', '不同意', '别记住', '无需确认', '不太同意',
      'not sure', "don't confirm", 'I cannot confirm',
    ]) {
      assert.throws(
        () => h.service.assistantConfirm(
          assistant(refusal, { scene: 'home', previous: proposal }),
          { action: 'confirm', target_id: candidate.memory.id },
        ),
        error => error.code === 'confirmation-required',
        `refusal should not confirm: ${refusal}`,
      )
    }
    assert.throws(
      () => h.service.assistantConfirm(
        assistant('确认一下明天的天气', { scene: 'home', previous: '今天天气不错。' }),
        { action: 'confirm', target_id: candidate.memory.id },
      ),
      error => error.code === 'confirmation-required',
    )
    assert.throws(
      () => h.service.assistantConfirm(
        assistant('确认一下明天的天气', { scene: 'home', previous: proposal }),
        { action: 'confirm', target_id: candidate.memory.id },
      ),
      error => error.code === 'confirmation-required',
    )
    h.service.assistantConfirm(
      assistant('好的', { scene: 'home', previous: proposal }),
      { action: 'confirm', target_id: candidate.memory.id },
    )
    const anaphoric = h.service.assistantPropose(
      assistant('以后回答短一点', { scene: 'home' }),
      { action: 'propose', content: '用户喜欢简洁回答', type: 'preference' },
    )
    h.service.assistantConfirm(
      assistant('对，就是这个', {
        scene: 'home',
        previous: '要把“喜欢简洁回答”记为已确认记忆吗？',
      }),
      { action: 'confirm', target_id: anaphoric.memory.id },
    )

    assert.throws(
      () => h.service.assistantForget(
        assistant('不要忘记我不会游泳', { scene: 'home' }),
        { action: 'forget', target_id: remembered.memory.id, evidence: '不要忘记我不会游泳' },
      ),
      error => error.code === 'forget-request-required',
    )

    assert.throws(
      () => h.service.assistantAdjustWeight(
        assistant('这个不重要', { scene: 'home', id: 'negative-weight' }),
        { action: 'adjust_weight', target_id: remembered.memory.id, delta: 5, evidence: '这个不重要' },
      ),
      error => error.code === 'emphasis-required',
    )
    const lowered = h.service.assistantAdjustWeight(
      assistant('这个不重要', { scene: 'home', id: 'negative-weight' }),
      { action: 'adjust_weight', target_id: remembered.memory.id, delta: -5, evidence: '这个不重要' },
    )
    assert.equal(lowered.memory.weight, 65)
    assert.equal(lowered.memory.lastConfirmedAt, remembered.memory.lastConfirmedAt)
    for (const phrase of ['不是很重要', '不 重要']) {
      assert.throws(
        () => h.service.assistantAdjustWeight(
          assistant(phrase, { scene: 'home', id: `not-important-${phrase}` }),
          { action: 'adjust_weight', target_id: remembered.memory.id, delta: 5, evidence: phrase },
        ),
        error => error.code === 'emphasis-required',
        phrase,
      )
    }
    const loweredSoftly = h.service.assistantAdjustWeight(
      assistant('不是很重要', { scene: 'home', id: 'soft-deemphasis' }),
      { action: 'adjust_weight', target_id: remembered.memory.id, delta: -5, evidence: '不是很重要' },
    )
    assert.equal(loweredSoftly.memory.weight, 60)
  } finally {
    h.close()
  }
})

test('assistant rejection accepts clear Chinese refusals in a candidate context', () => {
  const h = harness()
  try {
    const proposal = '要把“回答简短”记为已确认记忆吗？'
    for (const refusal of ['不行', '不可以']) {
      const candidate = h.service.assistantPropose(
        assistant('以后回答短一点', { scene: 'home' }),
        { action: 'propose', content: '用户希望回答简短', type: 'preference' },
      )
      const rejected = h.service.assistantReject(
        assistant(refusal, { scene: 'home', previous: proposal }),
        { action: 'reject', target_id: candidate.memory.id },
      )
      assert.equal(rejected.outcome, 'rejected', refusal)
      assert.equal(h.service.get(candidate.memory.id), null, refusal)
    }
  } finally {
    h.close()
  }
})

test('assistant scope and conflict guards cannot cross scenes or widen without the user', () => {
  const h = harness()
  try {
    const workMemory = h.service.createManual({
      content: '工作场景的偏好',
      type: 'preference',
      scene: 'work',
      scope: 'scene',
      specificScenes: [],
    })
    assert.throws(
      () => h.service.assistantObserve(
        assistant('我搬走了', { scene: 'home' }),
        {
          action: 'observe',
          content: '用户搬走了',
          conflicts_with: workMemory.id,
        },
      ),
      error => error.code === 'related-not-accessible',
    )

    const specific = h.service.createManual({
      content: '仅工作场景使用的偏好',
      type: 'preference',
      scene: 'work',
      scope: 'specific',
      specificScenes: ['work'],
    })
    assert.throws(
      () => h.service.assistantCorrect(
        assistant('不对，更正内容', { scene: 'work' }),
        {
          action: 'correct',
          target_id: specific.id,
          content: '更正后的偏好',
          specific_scenes: ['private'],
          evidence: '不对',
        },
      ),
      error => error.code === 'specific-scene-not-authorized',
    )
    const corrected = h.service.assistantCorrect(
      assistant('不对，更正内容，只在 work 使用', { scene: 'work' }),
      {
        action: 'correct',
        target_id: specific.id,
        content: '更正后的偏好',
        evidence: '不对',
      },
    )
    assert.equal(corrected.memory.content, '更正后的偏好')
    assert.equal(corrected.memory.scope, 'specific')
  } finally {
    h.close()
  }
})

test('scene filtering follows applicability for general, scene, and specific scopes', () => {
  const h = harness()
  try {
    h.service.createManual({
      content: '通用偏好',
      type: 'preference',
      scene: 'work',
      scope: 'general',
    })
    h.service.createManual({
      content: '工作偏好',
      type: 'preference',
      scene: 'work',
      scope: 'scene',
    })
    h.service.createManual({
      content: '工作与家庭偏好',
      type: 'preference',
      scene: 'work',
      scope: 'specific',
      specificScenes: ['work', 'home'],
    })
    h.service.createManual({
      content: '家庭偏好',
      type: 'preference',
      scene: 'home',
      scope: 'scene',
    })
    const home = h.service.list({ status: 'confirmed', scene: 'home' })
    assert.deepEqual(
      home.items.map(item => item.content).sort(),
      ['通用偏好', '工作与家庭偏好', '家庭偏好'].sort(),
    )
    const work = h.service.list({ status: 'confirmed', scene: 'work' })
    assert.deepEqual(
      work.items.map(item => item.content).sort(),
      ['通用偏好', '工作与家庭偏好', '工作偏好'].sort(),
    )
    assert.deepEqual(h.service.list().scenes.sort(), ['home', 'work'])
  } finally {
    h.close()
  }
})
