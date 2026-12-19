import { MemoryError } from './errors.js'

const MEMORY_REQUEST = /(记住|记下|记下来|帮我记|别忘|不要忘|不要忘记|保存.{0,8}记忆|存为记忆|remember|keep in mind|save (?:this|that)|don'?t forget)/iu
const LASTING_INSTRUCTION = /(?:(?:以后都|以后一直|今后|从今以后|从现在起|所有场景都|任何时候都|永远|总是用).{0,20}(?:用|回答|不要|别|需要|要|遵循|按照|执行|叫|称|说|做|保持|记住))|(?:(?:讨论这个项目时|在这个项目|在本项目|这个场景|在本场景|这个工作区).{0,20}(?:用|回答|不要|别|需要|遵循|按照|执行|保持))|(?:(?:always|from now on|every time).{0,24}(?:use|answer|reply|call|do|be|speak|respond|remember))/iu
const FORGET_REQUEST = /(忘记|忘掉|删掉|删除.{0,8}记忆|不要记|别记|不用记|forget|remove.{0,12}memory|delete.{0,12}memory)/iu
const REMEMBER_EXCEPTION = /(不要忘记|别忘记|别忘了|不要忘了|不想忘记|不能忘记|don'?t forget|do not forget)/iu
const CORRECTION_REQUEST = /(不对|不是|更正|纠正|订正|其实|说错|改一下|更正为|correct|actually|not .{0,30} but)/iu
const AFFIRMATIVE = /(确认|同意|记住|记下|保存|是的|对的|没错|好的|好吧|可以|允许|嗯|对|好|行|要|yes|ok|okay|sure|confirm|right|allow|correct)/iu
const CONSENT_AFFIRMATIVE = /(要|可以|允许|同意|是的|好|行|嗯|用|结合|需要|没问题|对|ok|yes|allow|include|sure)/iu
const REFUSAL_RAW = /\b(?:no|not|never|reject|unsure|disagree|cancel)\b|\b(?:don'?t|do not|cannot|can'?t|won'?t|will not)\b|not now|not sure/iu
const REFUSAL_COMPACT = /不要|不用|不行|不可以|不能|不同意|拒绝|不确认|不是的|不对|不准确|不确定|没同意|没想好|算了|暂不|先不|不需要|不想|不太|别(?:再|去)?(?:确认|同意|记住|记|保存|用|结合|需要|这样|了)|无需|不必|不是很重要|不重要|不赞同|反对/iu
const REMEMBER_REFUSAL_RAW = /(?:don'?t|do not|never|cannot|can'?t|won'?t|will not)\s+(?:remember|save|keep)/iu
const REMEMBER_REFUSAL_COMPACT = /(?:不要|不用|别|不必|不需要|无需|不想|不打算|不太想)(?:再|去)?(?:记住|记下|记下来|记这个|记这条|记它|记得|记|保存.{0,8}记忆|存为记忆)/iu
const FORGET_REFUSAL_RAW = /(?:don'?t|do not|never|cannot|can'?t|won'?t|will not)\s+(?:forget|remove|delete)/iu
const FORGET_REFUSAL_COMPACT = /(?:不要|不用|别|不必|不需要|无需)(?:再|去)?(?:删|删除|忘掉|忘记)|不想(?:删|删除|忘掉|忘记)|不太想(?:删|删除|忘掉|忘记)/iu
const CORRECTION_REFUSAL_RAW = /(?:don'?t|do not|never|cannot|can'?t|won'?t|will not)\s+(?:correct|change|fix)/iu
const CORRECTION_REFUSAL_COMPACT = /(?:不要|不用|别|不必|不需要|无需)(?:再|去)?(?:更正|纠正|改(?:一下)?|修改)|不想(?:更正|纠正|改|修改)/iu
const REJECTION_RAW = /\b(?:no|don'?t|do not|not now|cancel|reject)\b/iu
const REJECTION_COMPACT = /不用|不要|别记|算了|拒绝|不保存|不同意|不行|不可以|不能|不想|不需要|无需|不必|不太|别(?:再|去)?(?:记|保存|这样|了)/iu
const EMPHASIS = /(很重要|重要|强调|重视|关键|优先|特别重要|务必|必须有|must|important|priority|emphasize)/iu
const DEEMPHASIS = /(不重要|不是很重要|不是太重要|不很重要|没那么重要|降低|次要|不太重要|notimportant|lessimportant|lower|deprioritize|notthatimportant)/iu
const MEMORY_REFERENCE = /(记忆|记住|记下|记得|这条|建议|偏好|事实|范围|场景)/iu
const PURE_CONFIRMATION = /^(?:好的?|好吧|可以|行|嗯|是的?|对的?|没错|确认(?:一下)?|同意|没问题|当然|ok(?:ay)?|yes|sure|confirm|right|correct|要|好|对|就是|这个|这样)+$/iu
const PURE_VERIFICATION = /^(?:好的?|好吧|可以|行|嗯|是的?|对的?|没错|确认(?:一下)?|同意|没问题|当然|ok(?:ay)?|yes|sure|confirm|right|correct|要|好|对|还|住|在|这里|就是|这个|这样|还是|依然|仍然|如此|准确|有效|正确|它|这条)+$/iu
const PROPOSAL_QUESTION = /(要我|需要我|是否|要不要|可以|愿意).{0,32}(记住|记下|记下来|记为|记作|保存|存成|存为|转成|转为|记忆建议)|(记住|记下|保存|记为|存成|记忆).{0,20}(吗|么|\?|？)|(?:should i|do you want me to|shall i).{0,24}(?:remember|save|keep)|memory|remember|save.{0,16}memory/iu
const CROSS_SCENE_QUESTION = /(私人|私密|敏感|跨场景|其他场景|别的场景|private|sensitive|other scene|cross.scene|consent)/iu
const VERIFY_QUESTION = /(?:还|仍|依然|现在).{0,16}(?:吗|么|\?|？)|(?:准确|有效|正确|核实|对不对|是不是).{0,10}(?:吗|么|\?|？)|(?:确认|核实).{0,12}(?:仍然|准确|有效|正确)|still|valid|accurate|correct|verify/iu

const GLOBAL_SCOPE_HINT = /(以后都|以后一直|今后|从今以后|所有场景|通用|跨场景|任何场景|always|from now on|everywhere|all scenes|anywhere|global)/iu
const ALLOWED_HISTORY_USAGE = new Set(['history', 'current'])

function normalized(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .trim()
}

function compact(value) {
  return normalized(value).replace(/[\p{P}\p{Z}\s]/gu, '')
}

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function matchesIntent(value, rawPattern, compactPattern) {
  return rawPattern.test(normalized(value)) || compactPattern.test(compact(value))
}

function isRefusal(value) {
  return matchesIntent(value, REFUSAL_RAW, REFUSAL_COMPACT)
}

function isRememberRefusal(value) {
  return matchesIntent(value, REMEMBER_REFUSAL_RAW, REMEMBER_REFUSAL_COMPACT)
}

function isForgetRefusal(value) {
  return matchesIntent(value, FORGET_REFUSAL_RAW, FORGET_REFUSAL_COMPACT)
}

function isCorrectionRefusal(value) {
  return matchesIntent(value, CORRECTION_REFUSAL_RAW, CORRECTION_REFUSAL_COMPACT)
}

function isRejection(value) {
  return matchesIntent(value, REJECTION_RAW, REJECTION_COMPACT)
}

function isConfirmationReply(value, memory) {
  if (!affirmative(value)) return false
  const subject = compact(value)
  if (PURE_CONFIRMATION.test(subject)) return true
  return MEMORY_REFERENCE.test(subject)
}

function isPureVerification(value) {
  return !isRefusal(value) && PURE_VERIFICATION.test(compact(value))
}

function hasRememberIntent(value) {
  return !isRememberRefusal(value) && MEMORY_REQUEST.test(normalized(value))
}

function hasLastingInstruction(value) {
  return LASTING_INSTRUCTION.test(value)
}

function hasForgetIntent(value) {
  if (REMEMBER_EXCEPTION.test(normalized(value))) return false
  if (isForgetRefusal(value)) return false
  return FORGET_REQUEST.test(normalized(value))
}

function hasCorrectionIntent(value) {
  return !isCorrectionRefusal(value) && CORRECTION_REQUEST.test(normalized(value))
}

function affirmative(value) {
  return AFFIRMATIVE.test(normalized(value)) && !isRefusal(value)
}

function consentAffirmative(value) {
  return CONSENT_AFFIRMATIVE.test(normalized(value)) && !isRefusal(value)
}

function hasEmphasis(value) {
  const subject = compact(value)
  return EMPHASIS.test(subject) && !DEEMPHASIS.test(subject)
}

function hasDeemphasis(value) {
  return DEEMPHASIS.test(compact(value))
}

/**
 * Tie a confirmation to the actual memory whose content the assistant just
 * proposed. This prevents a generic "确认一下明天的天气" from confirming a
 * different candidate. The comparison tolerates the natural rewording used in
 * a question ("你还住在上海吗" for "常住上海") without ignoring the content.
 */
function mentionsMemory(previousText, memory) {
  const previous = compact(previousText)
  const full = compact(memory.content)
  if (previous === '' || full === '') return false
  if (previous.includes(compact(memory.id))) return true
  let content = full.replace(/^(?:用户|user|theuser)/iu, '')
  if (content.length < 2) content = full
  const size = content.length <= 4 ? 2 : 3
  for (let index = 0; index <= content.length - size; index += 1) {
    if (previous.includes(content.slice(index, index + size))) return true
  }
  return false
}

function requireEvidence(humanText, evidence, purpose) {
  const supplied = text(evidence)
  if (supplied === '') {
    throw new MemoryError(
      'evidence-required',
      `需要提供用户本轮原话作为依据，才能${purpose}。请先向用户确认。`,
      403,
    )
  }
  if (!compact(humanText).includes(compact(supplied))) {
    throw new MemoryError(
      'evidence-mismatch',
      '提供的依据不在用户本轮消息中，未写入记忆。',
      403,
    )
  }
  return supplied
}

function requireTopLevel(actor) {
  if (actor?.isSubagent) {
    throw new MemoryError('subagent-forbidden', '子代理不能读取、写入或修改个人记忆。', 403)
  }
}

function authorizeExplicitRemember(actor, evidence) {
  requireTopLevel(actor)
  const human = text(actor?.humanText)
  if (human === '') {
    throw new MemoryError('human-message-required', '需要来自用户的当前消息才能写入记忆。', 403)
  }
  if (isRememberRefusal(human)) {
    throw new MemoryError(
      'explicit-request-required',
      '用户本轮明确拒绝了记住；不能保存为已确认记忆。',
      403,
    )
  }
  if (!hasRememberIntent(human) && !hasLastingInstruction(human)) {
    throw new MemoryError(
      'explicit-request-required',
      '用户本轮没有明确要求记住或给出持续指令；请先提出建议，得到明确同意后再确认。',
      403,
    )
  }
  return requireEvidence(human, evidence, '直接保存为已确认记忆')
}

function confirmationContext(actor, memory) {
  const human = text(actor?.humanText)
  const previous = text(actor?.previousAssistantText)
  if (human === '') return false
  if (!PROPOSAL_QUESTION.test(previous)) return false
  if (!mentionsMemory(previous, memory)) return false
  return isConfirmationReply(human, memory)
}

function authorizeConfirmation(actor, memory) {
  requireTopLevel(actor)
  if (!confirmationContext(actor, memory)) {
    throw new MemoryError(
      'confirmation-required',
      '没有检测到用户对这条候选记忆的明确同意，或助手上一轮没有说清具体内容；不能由助手自行确认。',
      403,
    )
  }
}

function authorizeCrossSceneUse(actor) {
  const human = text(actor?.humanText)
  const previous = text(actor?.previousAssistantText)
  return CROSS_SCENE_QUESTION.test(previous) && consentAffirmative(human)
}

function authorizeForget(actor, evidence) {
  requireTopLevel(actor)
  const human = text(actor?.humanText)
  if (human === '') throw new MemoryError('human-message-required', '需要来自用户的当前消息才能遗忘。', 403)
  if (!hasForgetIntent(human)) {
    throw new MemoryError('forget-request-required', '用户本轮没有明确要求遗忘，不能删除记忆。', 403)
  }
  return requireEvidence(human, evidence, '删除记忆')
}

function authorizeCorrection(actor, evidence) {
  requireTopLevel(actor)
  const human = text(actor?.humanText)
  if (human === '') throw new MemoryError('human-message-required', '需要来自用户的当前消息才能更正。', 403)
  if (!hasCorrectionIntent(human)) {
    throw new MemoryError(
      'correction-request-required',
      '用户本轮没有明确更正；这应作为待确认的新观察处理，不能直接替换旧值。',
      403,
    )
  }
  return requireEvidence(human, evidence, '更正记忆')
}

function authorizeWeightAdjustment(actor, delta, evidence) {
  requireTopLevel(actor)
  const human = text(actor?.humanText)
  if (human === '') throw new MemoryError('human-message-required', '需要来自用户的当前消息才能调整权重。', 403)
  const basis = requireEvidence(human, evidence, '调整权重')
  if (delta > 0 && !hasEmphasis(basis)) {
    throw new MemoryError('emphasis-required', '用户本轮没有强调重要性，不能提高权重。', 403)
  }
  if (delta < 0 && !hasDeemphasis(basis)) {
    throw new MemoryError('deemphasis-required', '用户本轮没有明确降低重要性，不能降低权重。', 403)
  }
  return basis
}

function authorizeVerification(actor, evidence, memory) {
  requireTopLevel(actor)
  const human = text(actor?.humanText)
  const previous = text(actor?.previousAssistantText)
  if (human === '') throw new MemoryError('human-message-required', '需要来自用户的当前消息才能确认记忆。', 403)
  const basis = requireEvidence(human, evidence, '确认记忆仍然有效')
  if (isRefusal(human)) {
    throw new MemoryError('verification-context-required', '用户本轮没有确认这条记忆仍然有效。', 403)
  }
  const explicit = /(?:确认|核实|证明).{0,12}(?:仍然|还|依然|准确|有效|正确)|(?:仍然|还是|依然)(?:准确|有效|正确)|(?:still|remain).{0,10}(?:valid|accurate|correct)|confirm.{0,12}(?:valid|accurate|correct)/iu.test(human)
  if (explicit) return basis
  const tied = VERIFY_QUESTION.test(previous) && mentionsMemory(previous, memory) && isPureVerification(human)
  if (!tied) {
    throw new MemoryError(
      'verification-context-required',
      '没有检测到用户对“是否仍然有效”的明确回应，不能由助手自行刷新确信度。',
      403,
    )
  }
  return basis
}

function normalizeScenes(scenes) {
  if (!Array.isArray(scenes)) return []
  return [...new Set(scenes.filter(item => typeof item === 'string').map(item => item.trim()).filter(Boolean))]
}

function validateAssistantScope(actor, scope, specificScenes) {
  const human = text(actor?.humanText)
  if (scope === 'general' && !GLOBAL_SCOPE_HINT.test(human)) {
    throw new MemoryError(
      'general-scope-not-authorized',
      '用户没有明确表达跨场景使用的意图；按默认规则只能保存到当前场景。',
      403,
    )
  }
  if (scope === 'specific') {
    const scenes = normalizeScenes(specificScenes)
    if (scenes.length === 0) throw new MemoryError('invalid-scene', '至少需要指定一个场景')
    const compactHuman = compact(human)
    for (const scene of scenes) {
      if (scene !== actor.scene && !compactHuman.includes(compact(scene))) {
        throw new MemoryError(
          'specific-scene-not-authorized',
          `用户本轮没有提到场景“${scene}”，不能把记忆指定到该场景。`,
          403,
        )
      }
    }
  }
}

function sourceForRemember(actor) {
  return hasLastingInstruction(text(actor.humanText)) ? 'instruction' : 'explicit'
}

function accessibleForScene(memory, scene) {
  if (memory.scope === 'general') return true
  if (memory.scope === 'scene') return memory.scene === scene
  return memory.specificScenes.includes(scene)
}

function validateConflictTarget(store, actor, id) {
  const related = store.get(id)
  if (!related) throw new MemoryError('related-not-found', '发生冲突的旧记忆不存在', 404)
  if (related.status !== 'confirmed') throw new MemoryError('invalid-relation', '只能与已确认记忆建立冲突关系')
  if (!accessibleForScene(related, actor.scene)) {
    throw new MemoryError(
      'related-not-accessible',
      '发生冲突的旧记忆不在当前场景的可用范围内，不能由助手跨场景标记。',
      403,
    )
  }
  return related
}

export class MemoryService {
  /**
   * @param {import('./store.js').MemoryStore} store
   * @param {ReturnType<import('./config.js').resolveConfig>} config
   */
  constructor(store, config) {
    this.store = store
    this.config = config
  }

  list(filters) {
    const items = this.store.list(filters)
    return {
      items,
      counts: this.store.counts(),
      scenes: this.store.scenes(),
      types: ['fact', 'preference', 'experience', 'ongoing', 'boundary', 'growth'],
      policy: {
        temporaryTtlDays: this.config.temporaryTtlDays,
        weightDefault: this.config.weightDefault,
        weightExplicit: this.config.weightExplicit,
        weightDeltaMax: this.config.weightDeltaMax,
        confidenceDecayDays: this.config.confidenceDecayDays,
        confidenceDecayAmount: this.config.confidenceDecayAmount,
        confidenceVerifyThreshold: this.config.confidenceVerifyThreshold,
      },
    }
  }

  get(id) {
    return this.store.get(id)
  }

  createManual(input) {
    return this.store.createManual(input ?? {})
  }

  updateManual(id, version, patch) {
    return this.store.update(id, version, patch ?? {}, {
      correctionSource: 'manual_correction',
      sourceNote: null,
    })
  }

  confirmManual(id, version, patch) {
    return this.store.confirm(id, version, patch ?? {}, { source: undefined })
  }

  verifyManual(id, version) {
    return this.store.verify(id, version)
  }

  markUncertainManual(id, version) {
    return this.store.markUncertain(id, version)
  }

  deleteManual(id, version) {
    return this.store.delete(id, version)
  }

  assistantRecall(actor, args = {}) {
    requireTopLevel(actor)
    const usage = ALLOWED_HISTORY_USAGE.has(args.usage) ? args.usage : 'current'
    const includeOtherScenes = args.include_other_scenes === true
    const consent = includeOtherScenes && authorizeCrossSceneUse(actor)
    const scene = text(actor?.scene) || 'general'
    const state = usage === 'history' ? 'confirmed' : undefined
    const rows = this.store.list({ status: state, q: text(args.query) })
    const items = []
    let hiddenSensitiveCount = 0
    for (const memory of rows) {
      // A pending value is not usable as a current fact. It remains available
      // with a warning through usage "history" so the assistant can explain
      // the past without asserting it now.
      if (usage !== 'history' && memory.needsVerification) continue
      if (!accessibleForScene(memory, scene)) {
        // Temporary observations are never cross-scene; low-sensitivity
        // confirmed records may be used only when the assistant asks for them.
        if (memory.scope === 'scene' && memory.status === 'temporary') continue
        if (!includeOtherScenes) continue
        if (memory.scope === 'specific') continue
        if (memory.sensitive && !consent) {
          hiddenSensitiveCount += 1
          continue
        }
        if (memory.scope === 'scene' && memory.scene !== scene && memory.status === 'confirmed') {
          items.push({ ...memory, crossScene: true })
          continue
        }
        continue
      }
      // A general temporary observation is still temporary; it remains usable
      // for low-risk present adjustment but never for history.
      items.push({ ...memory, crossScene: false })
    }
    this.store.noteAccessed(items.map(item => item.id))
    return {
      usage,
      scene,
      items,
      needsConsent: hiddenSensitiveCount > 0 && !consent,
      hiddenSensitiveCount,
      consentPrompt: hiddenSensitiveCount > 0 && !consent ? '要结合你的私人信息吗？' : null,
    }
  }

  assistantRemember(actor, args = {}) {
    const evidence = authorizeExplicitRemember(actor, args.evidence)
    const scope = args.scope ?? 'scene'
    const specificScenes = args.specific_scenes ?? []
    validateAssistantScope(actor, scope, specificScenes)
    const content = args.content
    let related = null
    if (args.conflicts_with) {
      related = validateConflictTarget(this.store, actor, args.conflicts_with)
      const result = this.store.createTemporary({
        content,
        type: args.type,
        scope,
        scene: actor.scene,
        specificScenes,
        sensitive: args.sensitive,
        retention: args.retention ?? this.config.longTermRetention,
      }, {
        source: 'suggestion',
        sourceNote: evidence,
        relatedMemoryId: related.id,
        defaultWeight: this.config.weightExplicit,
        defaultRetention: this.config.longTermRetention,
      })
      return {
        outcome: 'needs_confirmation',
        reason: 'conflict',
        ...result,
      }
    }
    const result = this.store.createConfirmed({
      content,
      type: args.type,
      scope,
      scene: actor.scene,
      specificScenes,
      sensitive: args.sensitive,
      retention: args.retention ?? this.config.longTermRetention,
    }, {
      source: sourceForRemember(actor),
      sourceNote: evidence,
      scene: actor.scene,
    })
    return { outcome: 'saved', ...result }
  }

  assistantVerify(actor, args = {}) {
    const id = text(args.target_id)
    if (id === '') throw new MemoryError('missing-target', '需要指定要确认的记忆')
    const memory = this.store.get(id)
    if (!memory) throw new MemoryError('not-found', '这条记忆不存在或已被删除', 404)
    if (memory.status !== 'confirmed') throw new MemoryError('not-confirmed', '只有已确认记忆可以确认仍有效', 409)
    const evidence = authorizeVerification(actor, args.evidence, memory)
    const verified = this.store.verify(id, memory.version)
    return { outcome: 'verified', evidence, memory: verified }
  }

  assistantObserve(actor, args = {}) {
    requireTopLevel(actor)
    const scope = args.scope ?? 'scene'
    const specificScenes = args.specific_scenes ?? []
    validateAssistantScope(actor, scope, specificScenes)
    const relatedId = args.conflicts_with
      ? validateConflictTarget(this.store, actor, args.conflicts_with).id
      : null
    const result = this.store.createTemporary({
      content: args.content,
      type: args.type,
      scope,
      scene: actor.scene,
      specificScenes,
      sensitive: args.sensitive,
      retention: this.config.naturalRetention,
    }, {
      source: 'observation',
      sourceNote: text(args.evidence) || text(actor.humanText),
      relatedMemoryId: relatedId,
    })
    return { outcome: 'observed', ...result }
  }

  assistantPropose(actor, args = {}) {
    requireTopLevel(actor)
    const scope = args.scope ?? 'scene'
    const specificScenes = args.specific_scenes ?? []
    validateAssistantScope(actor, scope, specificScenes)
    const relatedId = args.conflicts_with
      ? validateConflictTarget(this.store, actor, args.conflicts_with).id
      : null
    const result = this.store.createTemporary({
      content: args.content,
      type: args.type,
      scope,
      scene: actor.scene,
      specificScenes,
      sensitive: args.sensitive,
      retention: this.config.naturalRetention,
    }, {
      source: 'suggestion',
      sourceNote: text(args.evidence) || text(actor.humanText),
      relatedMemoryId: relatedId,
    })
    return { outcome: 'proposed', ...result }
  }

  assistantConfirm(actor, args = {}) {
    const id = text(args.target_id)
    if (id === '') throw new MemoryError('missing-target', '需要指定要确认的候选记忆')
    const current = this.store.get(id)
    if (!current) throw new MemoryError('not-found', '这条记忆不存在或已被删除', 404)
    if (current.status !== 'temporary') throw new MemoryError('not-temporary', '这条记忆已经是已确认状态', 409)
    authorizeConfirmation(actor, current)
    const result = this.store.confirm(id, current.version, {})
    return { outcome: 'confirmed', ...result }
  }

  assistantReject(actor, args = {}) {
    requireTopLevel(actor)
    const human = text(actor?.humanText)
    const previous = text(actor?.previousAssistantText)
    if (!isRejection(human) || REMEMBER_EXCEPTION.test(normalized(human))) {
      throw new MemoryError('rejection-required', '用户本轮没有拒绝这条候选记忆。', 403)
    }
    const id = text(args.target_id)
    if (id === '') throw new MemoryError('missing-target', '需要指定要拒绝的候选记忆')
    const current = this.store.get(id)
    if (!current) throw new MemoryError('not-found', '这条记忆不存在或已被删除', 404)
    if (current.status !== 'temporary') throw new MemoryError('not-temporary', '只能拒绝尚未确认的候选记忆', 409)
    if (!PROPOSAL_QUESTION.test(previous) || !mentionsMemory(previous, current)) {
      throw new MemoryError(
        'rejection-context-required',
        '没有检测到助手上一轮说清这条候选内容、且用户随后拒绝的对话上下文。',
        403,
      )
    }
    const result = this.store.delete(id, current.version)
    return { outcome: 'rejected', ...result }
  }

  assistantCorrect(actor, args = {}) {
    const evidence = authorizeCorrection(actor, args.evidence)
    const id = text(args.target_id)
    if (id === '') throw new MemoryError('missing-target', '需要指定要更正的记忆')
    const current = this.store.get(id)
    if (!current) throw new MemoryError('not-found', '这条记忆不存在或已被删除', 404)
    const nextScope = args.scope ?? current.scope
    const nextScenes = args.specific_scenes ?? current.specificScenes
    const scopeChanged = nextScope !== current.scope
      || JSON.stringify(nextScenes) !== JSON.stringify(current.specificScenes)
    if (scopeChanged) {
      validateAssistantScope(actor, nextScope, nextScenes)
    }
    const patch = {
      ...(args.content !== undefined ? { content: args.content } : {}),
      ...(args.type !== undefined ? { type: args.type } : {}),
      ...(args.scope !== undefined ? { scope: args.scope } : {}),
      ...(args.specific_scenes !== undefined ? { specificScenes: args.specific_scenes } : {}),
      ...(args.sensitive !== undefined ? { sensitive: args.sensitive } : {}),
      ...(args.retention !== undefined ? { retention: args.retention } : {}),
    }
    const memory = this.store.update(id, current.version, patch, {
      correctionSource: 'assistant_correction',
      sourceNote: evidence,
    })
    return { outcome: 'corrected', memory }
  }

  assistantForget(actor, args = {}) {
    const evidence = authorizeForget(actor, args.evidence)
    const id = text(args.target_id)
    if (id === '') throw new MemoryError('missing-target', '需要指定要遗忘的记忆')
    const current = this.store.get(id)
    if (!current) throw new MemoryError('not-found', '这条记忆不存在或已被删除', 404)
    const result = this.store.delete(id, current.version)
    return { outcome: 'forgotten', evidence, ...result }
  }

  assistantAdjustWeight(actor, args = {}) {
    const id = text(args.target_id)
    if (id === '') throw new MemoryError('missing-target', '需要指定要调整权重的记忆')
    const delta = args.delta
    if (!Number.isSafeInteger(delta) || delta === 0) {
      throw new MemoryError('invalid-weight-delta', '权重调整必须是非零整数')
    }
    authorizeWeightAdjustment(actor, delta, args.evidence)
    const eventKey = text(actor?.humanId)
    if (eventKey === '') {
      throw new MemoryError('missing-event', '当前没有可归属的用户消息事件，未调整权重。', 403)
    }
    const result = this.store.adjustWeight(id, delta, eventKey)
    return { outcome: 'weight_updated', evidence: args.evidence, ...result }
  }

}
