window.__ModuleLoader__.load({
  id: '@local/dsh-personal-memory',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef, useCallback } = React

    const NS = 'personalMemory'
    const API = '/personal-memory/api'

    const zh = {
      panel: '记忆管理',
      title: '记忆管理',
      subtitle: '随时查看、纠正和删除助手对你的理解。',
      tab_confirmed: '已确认',
      tab_temporary: '临时观察',
      add: '新增记忆',
      refresh: '刷新',
      loading: '加载中…',
      retry: '重试',
      restoring: '正在恢复未保存的修改…',
      search_aria: '按内容搜索记忆',
      search_placeholder: '搜索记忆内容',
      all_types: '全部类型',
      all_scenes: '全部场景',
      filter_type_aria: '按类型筛选',
      filter_scene_aria: '按场景筛选',
      only_pending: '只看待核实',
      list_title: '记忆列表',
      list_count: '{count} 条',
      empty_confirmed: '还没有已确认的记忆。',
      empty_temporary: '没有临时观察。',
      empty_filtered: '没有符合当前筛选条件的记忆。',
      load_error: '无法加载记忆列表。',
      select_hint: '从列表中选择一条记忆，查看详情或编辑。',
      new_memory: '新增记忆',
      edit_memory: '记忆详情',
      unsaved: '有未保存修改',
      content_label: '内容',
      content_placeholder: '用一句话写下要记住的事…',
      type_label: '类型',
      scope_label: '适用范围',
      scene_label: '所属场景',
      specific_scenes_label: '仅限场景',
      specific_scenes_placeholder: '多个场景用逗号分隔，例如 work, personal',
      sensitive_label: '敏感信息',
      weight_label: '权重',
      weight_hint: '0–100。只调整权重不会刷新事实确认时间。',
      retention_label: '保留方式',
      source_label: '来源说明',
      created_label: '创建时间',
      last_confirmed_label: '最近确认',
      last_accessed_label: '最近调用',
      last_modified_label: '最近修改',
      expires_label: '到期时间',
      linked_label: '关联候选',
      status_label: '状态',
      confidence_label: '当前确信度',
      not_set: '—',
      never_accessed: '尚未调用',
      unconfirmed: '未确认',
      pending_badge: '待核实',
      sensitive_badge: '敏感',
      type_fact: '事实',
      type_preference: '偏好',
      type_experience: '经历',
      type_ongoing: '进行中事务',
      type_boundary: '相处边界',
      type_growth: '成长经历',
      scope_general: '通用',
      scope_scene: '所属场景',
      scope_specific: '仅限指定场景',
      scope_new_hint: '新增记忆默认通用；如果只想在某个场景使用，请改为所属场景或仅限指定场景。',
      retention_long_term: '长期保留',
      retention_natural: '自然遗忘',
      source_manual: '手工新增',
      source_explicit: '用户明确要求',
      source_instruction: '持续指令',
      source_observation: '临时观察',
      source_suggestion: '助手建议',
      source_manual_correction: '管理页更正',
      source_assistant_correction: '对话中更正',
      source_unknown: '未知来源',
      related_label: '关联的旧记忆',
      yes: '是',
      no: '否',
      temporary_note: '临时观察尚未确认；创建满 {days} 天仍未确认会自动删除。编辑临时观察不会自动确认。',
      confirmed_note: '已确认记忆可以用于历史回忆。自最近确认起每满 {days} 天，确信度降低 {amount}；降至 {threshold} 及以下时需先核实。',
      pending_note: '这条记忆待核实：在重新确认前，不应把它当作当前事实使用。',
      source_quote: '“{note}”',
      save: '保存修改',
      save_new: '保存',
      saving: '保存中…',
      confirm: '确认',
      confirming: '确认中…',
      cancel: '取消',
      discard: '放弃修改',
      reset: '还原',
      load_latest: '加载最新版本',
      stale_note: '这条记忆已在别处更新。加载最新版本会放弃当前未保存的修改。',
      confirm_title: '确认这条记忆？',
      confirm_description: '请检查保存的内容、适用范围和保留方式。确认后，这条记忆会转为已确认，并可用于历史回忆。',
      confirm_unsaved_note: '未保存的修改会一并保存并确认。',
      confirm_content: '内容',
      confirm_scope: '适用范围',
      confirm_retention: '保留方式',
      confirm_weight: '权重',
      confirm_replaces_note: '确认后会替换这条旧记忆：{content}',
      reject_delete: '拒绝并删除',
      delete_forever: '彻底删除',
      delete_title_confirmed: '彻底删除这条记忆？',
      delete_title_temporary: '拒绝并删除这条候选？',
      delete_description: '删除后无法恢复。',
      delete_impact_related: '同时删除 {count} 条关联候选。',
      delete_impact_none: '没有关联候选。',
      delete_unsaved_note: '未保存的修改也会被放弃。',
      delete_candidate_note: '关联的旧记忆不会被删除，仍会保持待核实状态。',
      confirm_delete: '彻底删除',
      confirm_delete_temporary: '拒绝并删除',
      deleting: '删除中…',
      verify: '确认仍有效',
      verifying: '确认中…',
      mark_uncertain: '标为待核实',
      marking: '标记中…',
      pending_requires_save: '请先保存修改，再执行此操作。',
      notice_saved: '已保存。',
      notice_created: '已创建。',
      notice_saved_hidden: '已保存，但当前筛选条件会隐藏这条记忆。',
      notice_created_hidden: '已创建，但当前筛选条件会隐藏这条记忆。',
      notice_confirmed_hidden: '已确认，但当前筛选条件会隐藏这条记忆。',
      notice_restored: '已恢复未保存的修改。',
      notice_confirmed: '已确认。',
      notice_confirmed_replaced: '已确认，并替换了关联的旧记忆。',
      notice_confirmed_merged: '已确认；相同范围内已有同一事实，已合并到现有记忆。',
      notice_verified: '已确认仍有效。',
      notice_marked: '已标为待核实。',
      notice_deleted: '已删除。',
      notice_reloaded: '已加载最新版本。',
      notice_stale_removed: '这条记忆已被删除，已关闭编辑。',
      correction_candidates_note: '保存内容更正会同时删除 {count} 条关联候选。',
      discard_title: '放弃未保存的修改？',
      discard_description: '这些修改还没有保存。继续操作会丢弃它们。',
      discard_continue: '放弃并继续',
      error_default: '操作失败，请重试。',
      error_duplicate: '相同范围内已经有这条记忆。',
      error_version_conflict: '这条记忆已被其他操作更新。请加载最新版本后再编辑。',
      error_not_found: '这条记忆不存在或已被删除。',
      error_empty_content: '记忆内容不能为空。',
      error_content_too_long: '记忆内容过长。',
      error_invalid_weight: '权重必须是 0 到 100 的整数。',
      error_invalid_scene: '场景填写无效。',
      error_invalid_scope: '适用范围无效。',
      error_invalid_retention: '保留方式无效。',
      error_invalid_type: '记忆类型无效。',
      error_not_temporary: '这条记忆已经是已确认状态。',
      error_not_confirmed: '只有已确认记忆可以执行这个操作。',
      error_unauthorized: '会话已过期，请刷新页面后重试。',
      error_forbidden: '没有权限访问记忆管理。',
      error_bad_request: '请求参数无效。',
      error_bad_json: '请求格式错误。',
      error_body_too_large: '提交的内容过大。',
      error_network: '网络请求失败。',
      validation_content: '请填写记忆内容。',
      validation_weight: '权重必须是 0 到 100 的整数。',
      validation_scene: '请填写所属场景。',
      validation_specific: '请至少填写一个指定场景。',
      row_weight: '权重 {weight}',
      row_confidence: '确信度 {confidence}',
      row_expires: '到期 {time}',
      row_status_confirmed: '已确认',
      row_status_temporary: '临时观察',
      row_scene: '场景：{scene}',
      general_all: '通用',
      specific_short: '仅限 {scenes}',
    }

    const en = {
      panel: 'Memory management',
      title: 'Memory management',
      subtitle: 'See, correct, and delete what the assistant understands about you.',
      tab_confirmed: 'Confirmed',
      tab_temporary: 'Temporary observations',
      add: 'Add memory',
      refresh: 'Refresh',
      loading: 'Loading…',
      retry: 'Retry',
      restoring: 'Restoring unsaved edits…',
      search_aria: 'Search memory content',
      search_placeholder: 'Search memory content',
      all_types: 'All types',
      all_scenes: 'All scenes',
      filter_type_aria: 'Filter by type',
      filter_scene_aria: 'Filter by scene',
      only_pending: 'Needs verification only',
      list_title: 'Memories',
      list_count: '{count}',
      empty_confirmed: 'No confirmed memories yet.',
      empty_temporary: 'No temporary observations.',
      empty_filtered: 'No memories match the current filters.',
      load_error: 'Could not load the memory list.',
      select_hint: 'Select a memory from the list to inspect or edit it.',
      new_memory: 'New memory',
      edit_memory: 'Memory details',
      unsaved: 'Unsaved changes',
      content_label: 'Content',
      content_placeholder: 'Write one fact or preference to remember…',
      type_label: 'Type',
      scope_label: 'Applies to',
      scene_label: 'Scene',
      specific_scenes_label: 'Only these scenes',
      specific_scenes_placeholder: 'Comma-separated, for example work, personal',
      sensitive_label: 'Sensitive',
      weight_label: 'Weight',
      weight_hint: '0–100. Changing only weight does not refresh the fact’s confirmation time.',
      retention_label: 'Retention',
      source_label: 'Source',
      created_label: 'Created',
      last_confirmed_label: 'Last confirmed',
      last_accessed_label: 'Last used',
      last_modified_label: 'Last modified',
      expires_label: 'Expires',
      linked_label: 'Linked candidates',
      status_label: 'Status',
      confidence_label: 'Current confidence',
      not_set: '—',
      never_accessed: 'Not used yet',
      unconfirmed: 'Unconfirmed',
      pending_badge: 'Needs verification',
      sensitive_badge: 'Sensitive',
      type_fact: 'Fact',
      type_preference: 'Preference',
      type_experience: 'Experience',
      type_ongoing: 'Ongoing matter',
      type_boundary: 'Boundary',
      type_growth: 'Assistant growth',
      scope_general: 'General',
      scope_scene: 'This scene only',
      scope_specific: 'Only specified scenes',
      scope_new_hint: 'New memories default to general. If one should apply only to a scene, choose this scene or specified scenes.',
      retention_long_term: 'Keep long-term',
      retention_natural: 'Allow natural forgetting',
      source_manual: 'Added manually',
      source_explicit: 'Explicit user request',
      source_instruction: 'Lasting instruction',
      source_observation: 'Temporary observation',
      source_suggestion: 'Assistant suggestion',
      source_manual_correction: 'Correction in the management page',
      source_assistant_correction: 'Correction in conversation',
      source_unknown: 'Unknown source',
      related_label: 'Linked old memory',
      yes: 'Yes',
      no: 'No',
      temporary_note: 'Temporary observations are unconfirmed. An unconfirmed item is deleted {days} days after creation. Editing it does not confirm it.',
      confirmed_note: 'Confirmed memories can be used for history. Confidence drops by {amount} for every {days} full days since the last confirmation; at {threshold} or below, verify it before use.',
      pending_note: 'This memory needs verification. Do not treat it as a current fact until it is confirmed again.',
      source_quote: '“{note}”',
      save: 'Save changes',
      save_new: 'Save',
      saving: 'Saving…',
      confirm: 'Confirm',
      confirming: 'Confirming…',
      cancel: 'Cancel',
      discard: 'Discard changes',
      reset: 'Reset',
      load_latest: 'Load latest',
      stale_note: 'This memory changed elsewhere. Loading the latest version discards your unsaved edits.',
      confirm_title: 'Confirm this memory?',
      confirm_description: 'Review the saved content, scope, and retention. Confirming makes the memory available for historical recall.',
      confirm_unsaved_note: 'Unsaved edits will be saved and confirmed.',
      confirm_content: 'Content',
      confirm_scope: 'Applies to',
      confirm_retention: 'Retention',
      confirm_weight: 'Weight',
      confirm_replaces_note: 'Confirming replaces this old memory: {content}',
      reject_delete: 'Reject and delete',
      delete_forever: 'Delete permanently',
      delete_title_confirmed: 'Delete this memory permanently?',
      delete_title_temporary: 'Reject and delete this candidate?',
      delete_description: 'This cannot be undone.',
      delete_impact_related: 'This also deletes {count} linked candidate(s).',
      delete_impact_none: 'No linked candidates.',
      delete_unsaved_note: 'Unsaved edits will also be discarded.',
      delete_candidate_note: 'The linked old memory is not deleted; it stays marked for verification.',
      confirm_delete: 'Delete permanently',
      confirm_delete_temporary: 'Reject and delete',
      deleting: 'Deleting…',
      verify: 'Confirm still valid',
      verifying: 'Confirming…',
      mark_uncertain: 'Mark for verification',
      marking: 'Marking…',
      pending_requires_save: 'Save your changes before using this action.',
      notice_saved: 'Saved.',
      notice_created: 'Created.',
      notice_saved_hidden: 'Saved, but the current filters hide this memory.',
      notice_created_hidden: 'Created, but the current filters hide this memory.',
      notice_confirmed_hidden: 'Confirmed, but the current filters hide this memory.',
      notice_restored: 'Restored unsaved edits.',
      notice_confirmed: 'Confirmed.',
      notice_confirmed_replaced: 'Confirmed and replaced the linked old memory.',
      notice_confirmed_merged: 'Confirmed; the same fact already existed in this scope and was merged.',
      notice_verified: 'Marked as still valid.',
      notice_marked: 'Marked for verification.',
      notice_deleted: 'Deleted.',
      notice_reloaded: 'Loaded the latest version.',
      notice_stale_removed: 'This memory was deleted, so the editor was closed.',
      correction_candidates_note: 'Saving this content correction also deletes {count} linked candidate(s).',
      discard_title: 'Discard unsaved changes?',
      discard_description: 'These changes have not been saved. Continuing will discard them.',
      discard_continue: 'Discard and continue',
      error_default: 'The operation failed. Please try again.',
      error_duplicate: 'A memory with this content already exists in the same scope.',
      error_version_conflict: 'This memory was changed by another operation. Load the latest version before editing.',
      error_not_found: 'This memory does not exist or was deleted.',
      error_empty_content: 'Memory content cannot be empty.',
      error_content_too_long: 'Memory content is too long.',
      error_invalid_weight: 'Weight must be an integer from 0 to 100.',
      error_invalid_scene: 'The scene is invalid.',
      error_invalid_scope: 'The scope is invalid.',
      error_invalid_retention: 'The retention mode is invalid.',
      error_invalid_type: 'The memory type is invalid.',
      error_not_temporary: 'This memory is already confirmed.',
      error_not_confirmed: 'This action requires a confirmed memory.',
      error_unauthorized: 'The session expired. Reload the page and sign in again.',
      error_forbidden: 'You do not have access to memory management.',
      error_bad_request: 'The request is invalid.',
      error_bad_json: 'The request body is malformed.',
      error_body_too_large: 'The submitted content is too large.',
      error_network: 'The network request failed.',
      validation_content: 'Enter memory content.',
      validation_weight: 'Weight must be an integer from 0 to 100.',
      validation_scene: 'Enter a scene.',
      validation_specific: 'Enter at least one specific scene.',
      row_weight: 'Weight {weight}',
      row_confidence: 'Confidence {confidence}',
      row_expires: 'Expires {time}',
      row_status_confirmed: 'Confirmed',
      row_status_temporary: 'Temporary',
      row_scene: 'Scene: {scene}',
      general_all: 'General',
      specific_short: 'Only {scenes}',
    }

    const TYPES = ['fact', 'preference', 'experience', 'ongoing', 'boundary', 'growth']
    const SCOPES = ['general', 'scene', 'specific']
    const RETENTIONS = ['long_term', 'natural']
    const DEFAULT_POLICY = {
      temporaryTtlDays: 30,
      weightDefault: 50,
      weightExplicit: 70,
      weightDeltaMax: 5,
      confidenceDecayDays: 90,
      confidenceDecayAmount: 10,
      confidenceVerifyThreshold: 60,
    }
    const DRAFT_KEY = 'personal-memory.unsaved.v1'

    function readStoredDraft() {
      if (typeof window === 'undefined') return null
      try {
        const raw = window.sessionStorage.getItem(DRAFT_KEY)
        if (!raw) return null
        const value = JSON.parse(raw)
        if (!value || typeof value !== 'object' || !value.draft || typeof value.draft !== 'object') return null
        return value
      } catch {
        return null
      }
    }

    function storeDraft(value) {
      if (typeof window === 'undefined') return
      try {
        window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(value))
      } catch {
        // A blocked or full session storage must not break editing.
      }
    }

    function clearStoredDraft() {
      if (typeof window === 'undefined') return
      try {
        window.sessionStorage.removeItem(DRAFT_KEY)
      } catch {
        // Ignore unavailable browser storage.
      }
    }

    function translate(t, key, params) {
      const text = t(key)
      if (typeof text !== 'string') return key
      if (!params) return text
      return text.replace(/\{([^}]+)\}/gu, (match, name) =>
        params[name] === undefined ? match : String(params[name]),
      )
    }

    class ApiError extends Error {
      constructor(code, message, status) {
        super(message || code)
        this.code = code || 'internal'
        this.status = status
      }
    }

    function messageFor(error, t) {
      if (error && error.code && error.code !== 'internal') {
        const key = `error_${String(error.code).replace(/-/gu, '_')}`
        const text = translate(t, key, null)
        if (text !== key) return text
      }
      return translate(t, 'error_default', null)
    }

    async function request(path, options = {}) {
      let response
      try {
        response = await fetch(API + path, {
          credentials: 'same-origin',
          ...options,
          headers: {
            accept: 'application/json',
            ...(options.body === undefined ? {} : { 'content-type': 'application/json' }),
            ...(options.headers || {}),
          },
        })
      } catch (error) {
        throw new ApiError('network', error instanceof Error ? error.message : String(error))
      }
      let payload = null
      try {
        payload = await response.json()
      } catch {
        payload = null
      }
      if (!response.ok) {
        throw new ApiError(
          payload && payload.error ? payload.error : response.status === 401 ? 'unauthorized' : 'internal',
          payload && payload.message ? payload.message : `HTTP ${response.status}`,
          response.status,
        )
      }
      return payload
    }

    function splitScenes(value) {
      return [...new Set(
        String(value || '')
          .split(/[,，;；\n]/u)
          .map(item => item.trim())
          .filter(Boolean),
      )]
    }

    function formatTime(value) {
      if (!value) return '—'
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return '—'
      try {
        return new Intl.DateTimeFormat(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(date)
      } catch {
        return date.toISOString()
      }
    }

    function toDraft(memory) {
      return {
        id: memory.id,
        version: memory.version,
        status: memory.status,
        type: memory.type,
        content: memory.content,
        scene: memory.scene,
        scope: memory.scope,
        specificScenesText: (memory.specificScenes || []).join(', '),
        sensitive: Boolean(memory.sensitive),
        weight: String(memory.weight),
        retention: memory.retention,
        needsVerification: Boolean(memory.needsVerification),
        source: memory.source,
        sourceNote: memory.sourceNote,
        linkedCandidateCount: memory.linkedCandidateCount || 0,
        relatedMemoryId: memory.relatedMemoryId || null,
        relatedMemoryContent: memory.relatedMemoryContent || null,
        relatedMemoryStatus: memory.relatedMemoryStatus || null,
        createdAt: memory.createdAt,
        lastConfirmedAt: memory.lastConfirmedAt,
        lastAccessedAt: memory.lastAccessedAt,
        lastModifiedAt: memory.lastModifiedAt,
        expiresAt: memory.expiresAt,
        confidence: memory.confidence,
      }
    }

    function emptyDraft(policy, t) {
      return {
        id: null,
        version: null,
        status: 'confirmed',
        type: 'fact',
        content: '',
        scene: 'general',
        scope: 'general',
        specificScenesText: '',
        sensitive: false,
        weight: String(policy.weightExplicit ?? 70),
        retention: 'long_term',
        needsVerification: false,
        source: 'manual',
        sourceNote: null,
        linkedCandidateCount: 0,
        relatedMemoryId: null,
        relatedMemoryContent: null,
        relatedMemoryStatus: null,
        createdAt: null,
        lastConfirmedAt: null,
        lastAccessedAt: null,
        lastModifiedAt: null,
        expiresAt: null,
        confidence: null,
      }
    }

    function payloadOf(draft) {
      const specificScenes = draft.scope === 'specific' ? splitScenes(draft.specificScenesText) : []
      const scene = draft.scope === 'scene'
        ? (String(draft.scene || '').trim() || 'general')
        : draft.scope === 'specific'
          ? (specificScenes[0] || String(draft.scene || '').trim() || 'general')
          : 'general'
      return {
        content: draft.content,
        type: draft.type,
        scene,
        scope: draft.scope,
        specificScenes,
        sensitive: Boolean(draft.sensitive),
        weight: Number(draft.weight),
        retention: draft.retention,
      }
    }

    function validateDraft(draft, t) {
      if (!String(draft.content || '').trim()) return translate(t, 'validation_content', null)
      if (draft.weight === '' || draft.weight === null || draft.weight === undefined) {
        return translate(t, 'validation_weight', null)
      }
      const weight = Number(draft.weight)
      if (!Number.isInteger(weight) || weight < 0 || weight > 100) {
        return translate(t, 'validation_weight', null)
      }
      if (draft.scope === 'scene' && !String(draft.scene || '').trim()) {
        return translate(t, 'validation_scene', null)
      }
      if (draft.scope === 'specific' && splitScenes(draft.specificScenesText).length === 0) {
        return translate(t, 'validation_specific', null)
      }
      return ''
    }

    function typeLabel(type, t) {
      return translate(t, `type_${type}`, null)
    }

    function scopeLabel(scope, t) {
      return translate(t, `scope_${scope}`, null)
    }

    function retentionLabel(retention, t) {
      return translate(t, `retention_${retention}`, null)
    }

    function sourceLabel(source, t) {
      const label = translate(t, `source_${source}`, null)
      return label === `source_${source}` ? translate(t, 'source_unknown', null) : label
    }

    function scopeDescription(memory, t) {
      if (memory.scope === 'general') return translate(t, 'scope_general', null)
      if (memory.scope === 'scene') {
        return `${translate(t, 'scope_scene', null)}: ${memory.scene}`
      }
      const scenes = (memory.specificScenes || []).join(', ')
      return `${translate(t, 'scope_specific', null)}: ${scenes}`
    }

    function sceneChipText(memory, t) {
      if (memory.scope === 'general') {
        return translate(t, 'row_scene', { scene: translate(t, 'general_all', null) })
      }
      if (memory.scope === 'specific') {
        return translate(t, 'row_scene', {
          scene: translate(t, 'specific_short', { scenes: (memory.specificScenes || []).join(', ') }),
        })
      }
      return translate(t, 'row_scene', { scene: memory.scene })
    }

    function confidenceText(memory, t) {
      if (memory.status === 'temporary' || memory.confidence === null || memory.confidence === undefined) {
        return translate(t, 'unconfirmed', null)
      }
      return `${memory.confidence}%`
    }

    function Button({ label, onClick, variant = 'default', disabled = false, title }) {
      return h('button', {
        type: 'button',
        className: 'pm-button',
        'data-variant': variant,
        disabled,
        title,
        onClick,
      }, label)
    }

    function Chip({ label, tone }) {
      return h('span', { className: 'pm-chip', 'data-tone': tone }, label)
    }

    function Modal({ title, onClose, busy, error, children, footer }) {
      const dialog = useRef(null)
      const onCloseRef = useRef(onClose)
      const busyRef = useRef(busy)
      onCloseRef.current = onClose
      busyRef.current = busy

      useEffect(() => {
        const previous = document.activeElement
        const node = dialog.current
        const focusable = () => {
          if (!node) return []
          return Array.from(node.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
          )).filter(element => element.getClientRects().length > 0)
        }
        const timer = window.setTimeout(() => {
          const first = focusable()[0]
          if (first) first.focus()
        }, 0)
        const onKeyDown = event => {
          if (event.key === 'Escape') {
            if (!busyRef.current) {
              event.preventDefault()
              onCloseRef.current()
            }
            return
          }
          if (event.key !== 'Tab') return
          const items = focusable()
          if (items.length === 0) return
          const first = items[0]
          const last = items[items.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => {
          window.clearTimeout(timer)
          window.removeEventListener('keydown', onKeyDown)
          if (previous && typeof previous.focus === 'function') previous.focus()
        }
      }, [])

      return h(
        'div',
        {
          className: 'pm-modal-backdrop',
          onMouseDown: event => {
            if (event.target === event.currentTarget && !busy) onClose()
          },
        },
        h(
          'div',
          {
            className: 'pm-modal',
            role: 'dialog',
            'aria-modal': true,
            'aria-labelledby': 'pm-modal-title',
            ref: dialog,
          },
          h('h2', { className: 'pm-modal-title', id: 'pm-modal-title' }, title),
          h(
            'div',
            { className: 'pm-modal-body' },
            children,
            error ? h('p', { className: 'pm-error', role: 'alert' }, error) : null,
          ),
          h('div', { className: 'pm-modal-footer' }, footer),
        ),
      )
    }

    function SummaryRow({ label, value }) {
      return h(
        'div',
        { className: 'pm-summary-row' },
        h('span', { className: 'pm-summary-key' }, label),
        h('span', { className: 'pm-summary-value' }, value),
      )
    }

    function PanelIcon(props) {
      const size = props.size || 16
      const color = props.active
        ? 'var(--dsw-alias-brand-primary)'
        : 'var(--dsw-alias-label-secondary)'
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          'aria-hidden': true,
          style: { display: 'block', color, flex: 'none' },
        },
        h('path', {
          d: 'M6.5 4.5h9A2.5 2.5 0 0 1 18 7v11.5H9A2.5 2.5 0 0 1 6.5 16V4.5Z',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 1.6,
          'stroke-linejoin': 'round',
        }),
        h('path', {
          d: 'M9 9h6M9 12h4.5',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 1.6,
          'stroke-linecap': 'round',
        }),
        h('path', {
          d: 'M6.5 8.5h-1A1.5 1.5 0 0 0 4 10v7.5A1.5 1.5 0 0 0 5.5 19H16',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 1.6,
          'stroke-linecap': 'round',
        }),
      )
    }

    const STYLE = `
      .pm-page, .pm-page *, .pm-modal, .pm-modal * { box-sizing: border-box; }
      .pm-page {
        display: flex; flex-direction: column; height: 100%; min-height: 0; min-width: 0;
        background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
        font: 13px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif;
      }
      .pm-header { flex: none; display: flex; align-items: flex-start; justify-content: space-between;
        gap: 16px; padding: 20px 24px 12px; }
      .pm-heading { min-width: 0; }
      .pm-title { margin: 0; font-size: 20px; line-height: 28px; font-weight: 600; }
      .pm-subtitle { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
      .pm-header-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .pm-tabs { flex: none; display: flex; gap: 4px; padding: 0 24px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .pm-tab { border: 0; background: transparent; color: var(--dsw-alias-label-secondary);
        padding: 10px 12px; font: inherit; font-size: 13px; line-height: 20px; cursor: pointer;
        border-bottom: 2px solid transparent; margin-bottom: -1px; white-space: nowrap; }
      .pm-tab:hover { color: var(--dsw-alias-label-primary); }
      .pm-tab:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 4px; }
      .pm-tab[aria-selected=true] { color: var(--dsw-alias-brand-primary); border-bottom-color: var(--dsw-alias-brand-primary); font-weight: 600; }
      .pm-tab:disabled { opacity: 0.5; cursor: default; }
      .pm-toolbar { flex: none; display: flex; align-items: center; flex-wrap: wrap; gap: 8px;
        padding: 12px 24px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .pm-search { flex: 1 1 220px; min-width: 170px; }
      .pm-filter { flex: 0 1 160px; min-width: 118px; }
      .pm-check { display: inline-flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary);
        font-size: 12px; line-height: 18px; white-space: nowrap; }
      .pm-check input { accent-color: var(--dsw-alias-brand-primary); }
      .pm-check input:disabled { opacity: 0.5; cursor: not-allowed; }
      .pm-content { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 420px; overflow: hidden; }
      .pm-list { min-height: 0; overflow-y: auto; padding: 16px 24px 24px; }
      .pm-list-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
      .pm-list-title { margin: 0; font-size: 14px; line-height: 22px; font-weight: 600; }
      .pm-list-count { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
      .pm-rows { display: flex; flex-direction: column; gap: 6px; }
      .pm-row { width: 100%; text-align: left; border: 1px solid transparent; border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1); color: inherit; font: inherit; cursor: pointer;
        padding: 12px; display: flex; flex-direction: column; gap: 8px; }
      .pm-row:hover { border-color: var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); }
      .pm-row:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }
      .pm-row[aria-current=true] { border-color: var(--dsw-alias-brand-primary);
        background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1)); }
      .pm-row:disabled { opacity: 0.55; cursor: default; }
      .pm-row-content { font-size: 14px; line-height: 20px; color: var(--dsw-alias-label-primary);
        overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .pm-chips { display: flex; flex-wrap: wrap; gap: 4px; }
      .pm-chip { display: inline-flex; align-items: center; border-radius: 4px; padding: 1px 6px;
        font-size: 11px; line-height: 18px; background: var(--dsw-alias-bg-base);
        color: var(--dsw-alias-label-secondary); border: 0.5px solid var(--dsw-alias-border-l1); }
      .pm-chip[data-tone=accent] { color: var(--dsw-alias-brand-primary);
        border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 40%, transparent);
        background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent); }
      .pm-chip[data-tone=warn] { color: var(--dsw-alias-state-warn-primary);
        border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 42%, transparent);
        background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent); font-weight: 600; }
      .pm-editor { min-height: 0; overflow-y: auto; padding: 16px 20px 28px;
        border-left: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); }
      .pm-editor:focus { outline: none; }
      .pm-editor:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }
      .pm-editor-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
      .pm-editor-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 600; }
      .pm-editor-badges { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 4px; }
      .pm-form { display: flex; flex-direction: column; gap: 12px; border: 0; margin: 0; padding: 0; min-width: 0; }
      .pm-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
      .pm-grid-2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; }
      .pm-label { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; font-weight: 600; }
      .pm-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 17px; }
      .pm-input, .pm-select, .pm-textarea { width: 100%; border: 0.5px solid var(--dsw-alias-border-l1);
        border-radius: 8px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
        font: inherit; font-size: 13px; }
      .pm-input, .pm-select { height: 34px; padding: 0 10px; }
      .pm-textarea { padding: 8px 10px; resize: vertical; min-height: 96px; line-height: 1.55; }
      .pm-input:focus, .pm-select:focus, .pm-textarea:focus {
        outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -1px; border-color: transparent; }
      .pm-input::placeholder, .pm-textarea::placeholder { color: var(--dsw-alias-label-secondary); opacity: 0.75; }
      .pm-checkbox { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; line-height: 20px; }
      .pm-checkbox input { accent-color: var(--dsw-alias-brand-primary); }
      .pm-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 14px; }
      .pm-button { border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px;
        border-radius: 8px; padding: 7px 12px; cursor: pointer; white-space: nowrap; }
      .pm-button:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
      .pm-button:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .pm-button:disabled { opacity: 0.45; cursor: not-allowed; }
      .pm-button[data-variant=primary] { border-color: var(--dsw-alias-brand-primary);
        background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); font-weight: 600; }
      .pm-button[data-variant=primary]:hover:not(:disabled) {
        background: color-mix(in srgb, var(--dsw-alias-brand-primary) 88%, var(--dsw-alias-label-primary)); }
      .pm-button[data-variant=danger] { color: var(--dsw-alias-state-error-primary);
        border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l1)); }
      .pm-button[data-variant=danger]:hover:not(:disabled) {
        background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); }
      .pm-button[data-variant=quiet] { border-color: transparent; background: transparent; color: var(--dsw-alias-label-secondary); }
      .pm-button[data-variant=quiet]:hover:not(:disabled) { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
      .pm-provider { display: flex; align-items: center; gap: 8px; }
      .pm-error { margin: 0; padding: 8px 10px; border-radius: 8px;
        border: 1px solid var(--dsw-alias-state-error-primary);
        background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-base));
        color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
      .pm-notice { flex: none; margin: 8px 24px 0; padding: 8px 10px; border-radius: 8px;
        border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-state-success-primary); font-size: 12px; line-height: 18px; }
      .pm-load-error { margin-bottom: 10px; }
      .pm-empty { margin: 0; padding: 24px 4px; color: var(--dsw-alias-label-secondary); font-size: 13px; text-align: center; }
      .pm-meta { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--dsw-alias-border-l1);
        display: flex; flex-direction: column; gap: 7px; }
      .pm-meta-row { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 8px;
        font-size: 12px; line-height: 18px; }
      .pm-meta-key { color: var(--dsw-alias-label-secondary); }
      .pm-meta-value { min-width: 0; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
      .pm-meta-quote { display: block; margin-top: 2px; color: var(--dsw-alias-label-secondary); }
      .pm-modal-backdrop { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center;
        padding: 24px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 25%, transparent); backdrop-filter: blur(2px); }
      .pm-modal { width: min(520px, 100%); max-height: calc(100vh - 48px); display: flex; flex-direction: column;
        background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); border-radius: 14px;
        box-shadow: 0 12px 32px color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent); overflow: hidden; }
      .pm-modal-title { margin: 0; padding: 18px 20px 0; font-size: 16px; line-height: 24px; font-weight: 600; }
      .pm-modal-body { padding: 10px 20px 4px; overflow-y: auto; display: flex; flex-direction: column;
        gap: 10px; font-size: 13px; line-height: 20px; }
      .pm-modal-footer { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; padding: 14px 20px 18px; }
      .pm-modal-copy { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
      .pm-modal-warning { margin: 0; color: var(--dsw-alias-state-warn-primary); font-size: 12px; line-height: 18px; }
      .pm-summary { margin: 0; display: flex; flex-direction: column; gap: 6px; }
      .pm-summary-row { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 8px; }
      .pm-summary-key { color: var(--dsw-alias-label-secondary); }
      .pm-summary-value { min-width: 0; overflow-wrap: anywhere; }
      .pm-muted { color: var(--dsw-alias-label-secondary); }
      .pm-inline { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      @media (max-width: 940px) {
        .pm-header { padding: 16px 16px 10px; flex-wrap: wrap; }
        .pm-tabs { padding: 0 16px; overflow-x: auto; }
        .pm-toolbar { padding: 10px 16px; }
        .pm-content { display: block; overflow-y: auto; }
        .pm-list { overflow: visible; padding: 12px 16px 16px; }
        .pm-editor { overflow: visible; border-left: 0; border-top: 1px solid var(--dsw-alias-border-l1); padding: 16px; }
        .pm-editor[data-empty=true] { display: none; }
        .pm-notice { margin: 8px 16px 0; }
      }
    `

    function MemoryPage(props) {
      const t = props.t || (key => key)
      const [tab, setTab] = useState('confirmed')
      const [q, setQ] = useState('')
      const [typeFilter, setTypeFilter] = useState('')
      const [sceneFilter, setSceneFilter] = useState('')
      const [needsFilter, setNeedsFilter] = useState(false)
      const [items, setItems] = useState([])
      const [counts, setCounts] = useState({ confirmed: 0, temporary: 0 })
      const [scenes, setScenes] = useState([])
      const [policy, setPolicy] = useState(DEFAULT_POLICY)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState('')
      const [selectedId, setSelectedId] = useState(null)
      const [draft, setDraft] = useState(null)
      const [baseline, setBaseline] = useState(null)
      const [editorMode, setEditorMode] = useState(null)
      const [dirty, setDirty] = useState(false)
      const [busy, setBusy] = useState(null)
      const [error, setError] = useState('')
      const [stale, setStale] = useState(false)
      const [restorePending, setRestorePending] = useState(() => readStoredDraft() !== null)
      const [restoreError, setRestoreError] = useState('')
      const [notice, setNotice] = useState('')
      const [modal, setModal] = useState(null)
      const [modalError, setModalError] = useState('')
      const sequence = useRef(0)
      const pendingNavigation = useRef(null)
      const draftRef = useRef(null)
      const editorRef = useRef(null)
      const restoreStarted = useRef(false)
      draftRef.current = draft

      const load = useCallback(async (overrides = {}) => {
        const requestId = ++sequence.current
        const status = overrides.status ?? tab
        const queryText = overrides.q ?? q
        const type = overrides.type ?? typeFilter
        const scene = overrides.scene ?? sceneFilter
        const onlyPending = overrides.needsVerification ?? needsFilter
        const params = new URLSearchParams({ status })
        if (queryText.trim()) params.set('q', queryText.trim())
        if (type) params.set('type', type)
        if (scene) params.set('scene', scene)
        if (onlyPending) params.set('needsVerification', '1')
        setLoading(true)
        try {
          const data = await request(`/list?${params.toString()}`)
          if (requestId !== sequence.current) return
          setItems(Array.isArray(data.items) ? data.items : [])
          setCounts(data.counts || { confirmed: 0, temporary: 0 })
          setScenes(Array.isArray(data.scenes) ? data.scenes : [])
          if (data.policy) setPolicy({ ...DEFAULT_POLICY, ...data.policy })
          setLoadError('')
        } catch (cause) {
          if (requestId !== sequence.current) return
          setLoadError(messageFor(cause, t))
        } finally {
          if (requestId === sequence.current) setLoading(false)
        }
      }, [tab, q, typeFilter, sceneFilter, needsFilter, t])

      useEffect(() => {
        // Invalidate any list request that started before this filter/tab
        // transition, including responses that arrive during the debounce.
        sequence.current += 1
        const timer = window.setTimeout(() => {
          void load()
        }, q.trim() ? 180 : 0)
        return () => window.clearTimeout(timer)
      }, [load, q])

      useEffect(() => {
        if (!notice) return undefined
        const timer = window.setTimeout(() => setNotice(''), 4000)
        return () => window.clearTimeout(timer)
      }, [notice])

      useEffect(() => {
        if (!draft || !dirty) {
          if (!restorePending) clearStoredDraft()
          return
        }
        storeDraft({
          draft,
          baseline,
          editorMode: editorMode ?? 'edit',
          tab,
        })
      }, [draft, baseline, editorMode, tab, dirty, restorePending])

      useEffect(() => {
        if (!dirty) return undefined
        const protect = event => {
          event.preventDefault()
          event.returnValue = ''
        }
        window.addEventListener('beforeunload', protect)
        return () => window.removeEventListener('beforeunload', protect)
      }, [dirty])

      useEffect(() => {
        if (restoreStarted.current) return
        restoreStarted.current = true
        const stored = readStoredDraft()
        if (!stored) {
          setRestorePending(false)
          return
        }
        const storedDraft = stored.draft
        const targetTab = stored.tab === 'temporary' ? 'temporary' : 'confirmed'
        if (storedDraft.id) {
          void request(`/get?id=${encodeURIComponent(storedDraft.id)}`).then(data => {
            const server = toDraft(data.memory)
            setTab(targetTab)
            setSelectedId(server.id)
            setEditorMode('edit')
            setDraft(storedDraft)
            setBaseline(server)
            setDirty(true)
            setRestorePending(false)
            setRestoreError('')
            setModal(null)
            setNotice(translate(t, 'notice_restored', null))
            if (server.version !== storedDraft.version) {
              setStale(true)
              setError(translate(t, 'error_version_conflict', null))
            }
          }).catch(cause => {
            if (cause && cause.code === 'not-found') {
              clearStoredDraft()
              setRestorePending(false)
            } else {
              setRestoreError(messageFor(cause, t))
            }
          })
        } else {
          const base = stored.baseline && typeof stored.baseline === 'object'
            ? stored.baseline
            : emptyDraft(DEFAULT_POLICY, t)
          setTab(targetTab)
          setSelectedId(null)
          setEditorMode('new')
          setDraft(storedDraft)
          setBaseline(base)
          setDirty(true)
          setRestorePending(false)
          setRestoreError('')
          setStale(false)
          setModal(null)
          setNotice(translate(t, 'notice_restored', null))
        }
      }, [])

      useEffect(() => {
        if (!selectedId || dirty || busy || !draftRef.current) return
        const current = items.find(item => item.id === selectedId)
        if (!current) return
        if (current.version !== draftRef.current.version) return
        const next = toDraft(current)
        setDraft(next)
        setBaseline(next)
      }, [items, selectedId, dirty, busy])

      const clearEditor = useCallback(() => {
        setSelectedId(null)
        setDraft(null)
        setBaseline(null)
        setEditorMode(null)
        setDirty(false)
        clearStoredDraft()
        setError('')
        setStale(false)
        setModalError('')
        setNotice('')
      }, [])

      const closeModal = useCallback(() => {
        if (busy) return
        pendingNavigation.current = null
        setModal(null)
        setModalError('')
      }, [busy])

      const openDiscard = useCallback(action => {
        pendingNavigation.current = action
        setModalError('')
        setModal({ kind: 'discard' })
      }, [])

      const requireClean = useCallback(action => {
        if (dirty && draft) {
          openDiscard(action)
          return
        }
        action()
      }, [dirty, draft, openDiscard])

      const revealEditor = useCallback(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
        if (!window.matchMedia('(max-width: 940px)').matches) return
        window.setTimeout(() => {
          const node = editorRef.current
          if (!node) return
          node.scrollIntoView({ behavior: 'smooth', block: 'start' })
          node.focus({ preventScroll: true })
        }, 0)
      }, [])

      const applySelection = useCallback(memory => {
        const next = toDraft(memory)
        setEditorMode('edit')
        setSelectedId(memory.id)
        setDraft(next)
        setBaseline(next)
        setDirty(false)
        clearStoredDraft()
        setError('')
        setStale(false)
        setModalError('')
        setNotice('')
        setModal(null)
        revealEditor()
      }, [revealEditor])

      const selectItem = useCallback(memory => {
        if (busy || restorePending) return
        if (draft && draft.id === memory.id && editorMode === 'edit') {
          if (!dirty) applySelection(memory)
          return
        }
        requireClean(() => applySelection(memory))
      }, [busy, restorePending, draft, dirty, editorMode, requireClean, applySelection])

      const startNew = useCallback(() => {
        const next = emptyDraft(policy, t)
        setEditorMode('new')
        setSelectedId(null)
        setDraft(next)
        setBaseline(next)
        setDirty(false)
        clearStoredDraft()
        setError('')
        setStale(false)
        setModalError('')
        setNotice('')
        setModal(null)
        revealEditor()
      }, [policy, t, revealEditor])

      const newMemory = useCallback(() => {
        if (busy || restorePending) return
        requireClean(startNew)
      }, [busy, restorePending, requireClean, startNew])

      const changeTab = next => {
        if (busy || restorePending) return
        if (next === tab) return
        requireClean(() => {
          if (next === 'temporary') setNeedsFilter(false)
          setTab(next)
          clearEditor()
        })
      }

      const setField = (key, value) => {
        setDraft(previous => previous ? { ...previous, [key]: value } : previous)
        setDirty(true)
        setError('')
        setNotice('')
      }

      const setScope = value => {
        setDraft(previous => {
          if (!previous) return previous
          if (value === 'general') {
            return { ...previous, scope: value, scene: 'general', specificScenesText: '' }
          }
          if (value === 'specific') {
            const scenes = splitScenes(previous.specificScenesText)
            const preferred = previous.scene && previous.scene !== 'general' ? previous.scene : ''
            return {
              ...previous,
              scope: value,
              scene: scenes[0] || previous.scene || 'general',
              specificScenesText: previous.specificScenesText || preferred,
            }
          }
          return {
            ...previous,
            scope: value,
            scene: previous.scene || 'general',
            specificScenesText: '',
          }
        })
        setDirty(true)
        setError('')
        setNotice('')
      }

      const resetDraft = () => {
        if (!baseline) return
        setDraft(baseline)
        setDirty(false)
        clearStoredDraft()
        setError('')
      }

      async function loadLatestNow() {
        if (!draft || !draft.id || busy) return
        setBusy('reload')
        setError('')
        try {
          const data = await request(`/get?id=${encodeURIComponent(draft.id)}`)
          const next = toDraft(data.memory)
          const nextTab = next.status === 'temporary' ? 'temporary' : 'confirmed'
          setTab(nextTab)
          setSelectedId(next.id)
          setDraft(next)
          setBaseline(next)
          setEditorMode('edit')
          setDirty(false)
          clearStoredDraft()
          setStale(false)
          setModal(null)
          setModalError('')
          setNotice(translate(t, 'notice_reloaded', null))
          await load({ status: nextTab })
        } catch (cause) {
          if (cause && cause.code === 'not-found') {
            clearEditor()
            setNotice(translate(t, 'notice_stale_removed', null))
            return
          }
          setError(messageFor(cause, t))
        } finally {
          setBusy(null)
        }
      }

      function requestLoadLatest() {
        if (!draft || !draft.id || busy) return
        if (dirty) {
          openDiscard(() => { void loadLatestNow() })
        } else {
          void loadLatestNow()
        }
      }

      async function saveDraft() {
        if (!draft || busy) return
        const invalid = validateDraft(draft, t)
        if (invalid) {
          setError(invalid)
          return
        }
        setBusy('save')
        setError('')
        try {
          const payload = payloadOf(draft)
          if (editorMode === 'new') {
            const data = await request('/create', { method: 'POST', body: JSON.stringify(payload) })
            const next = toDraft(data.memory)
            setTab('confirmed')
            setSelectedId(next.id)
            setDraft(next)
            setBaseline(next)
            setEditorMode('edit')
            setDirty(false)
            clearStoredDraft()
            setStale(false)
            setNotice(translate(
              t,
              matchesCurrentFilters(data.memory, 'confirmed') ? 'notice_created' : 'notice_created_hidden',
              null,
            ))
            await load({ status: 'confirmed' })
          } else {
            const data = await request('/update', {
              method: 'POST',
              body: JSON.stringify({ id: draft.id, version: draft.version, patch: payload }),
            })
            const next = toDraft(data.memory)
            setSelectedId(next.id)
            setDraft(next)
            setBaseline(next)
            setDirty(false)
            clearStoredDraft()
            setStale(false)
            setNotice(translate(
              t,
              matchesCurrentFilters(data.memory, data.memory.status) ? 'notice_saved' : 'notice_saved_hidden',
              null,
            ))
            await load()
          }
        } catch (cause) {
          setError(messageFor(cause, t))
          setStale(cause && cause.code === 'version-conflict')
        } finally {
          setBusy(null)
        }
      }

      function openConfirm() {
        if (!draft || busy) return
        const invalid = validateDraft(draft, t)
        if (invalid) {
          setError(invalid)
          return
        }
        setError('')
        setModalError('')
        setModal({ kind: 'confirm' })
      }

      function openDelete() {
        if (!draft || busy) return
        setError('')
        setModalError('')
        setModal({ kind: 'delete' })
      }

      async function confirmCandidate() {
        if (!draft || busy) return
        const invalid = validateDraft(draft, t)
        if (invalid) {
          setModalError(invalid)
          return
        }
        setBusy('confirm')
        setModalError('')
        try {
          const data = await request('/confirm', {
            method: 'POST',
            body: JSON.stringify({
              id: draft.id,
              version: draft.version,
              patch: payloadOf(draft),
            }),
          })
          const next = toDraft(data.memory)
          setTab('confirmed')
          setSelectedId(next.id)
          setDraft(next)
          setBaseline(next)
          setEditorMode('edit')
          setDirty(false)
          clearStoredDraft()
          setStale(false)
          setModal(null)
          setNotice(translate(
            t,
            matchesCurrentFilters(data.memory, 'confirmed')
              ? data.replaced
                ? 'notice_confirmed_replaced'
                : data.merged
                  ? 'notice_confirmed_merged'
                  : 'notice_confirmed'
              : 'notice_confirmed_hidden',
            null,
          ))
          await load({ status: 'confirmed' })
        } catch (cause) {
          const message = messageFor(cause, t)
          setModalError(message)
          if (cause && cause.code === 'version-conflict') {
            setStale(true)
            setError(message)
          }
        } finally {
          setBusy(null)
        }
      }

      async function deleteCurrent() {
        if (!draft || busy) return
        setBusy('delete')
        setModalError('')
        try {
          await request('/delete', {
            method: 'POST',
            body: JSON.stringify({ id: draft.id, version: draft.version }),
          })
          setModal(null)
          clearEditor()
          setNotice(translate(t, 'notice_deleted', null))
          await load()
        } catch (cause) {
          const message = messageFor(cause, t)
          setModalError(message)
          if (cause && cause.code === 'version-conflict') {
            setStale(true)
            setError(message)
          }
        } finally {
          setBusy(null)
        }
      }

      async function verifyCurrent() {
        if (!draft || busy || dirty) return
        setBusy('verify')
        setError('')
        try {
          const data = await request('/verify', {
            method: 'POST',
            body: JSON.stringify({ id: draft.id, version: draft.version }),
          })
          const next = toDraft(data.memory)
          setDraft(next)
          setBaseline(next)
          setStale(false)
          setNotice(translate(t, 'notice_verified', null))
          await load()
        } catch (cause) {
          setError(messageFor(cause, t))
          setStale(cause && cause.code === 'version-conflict')
        } finally {
          setBusy(null)
        }
      }

      async function markUncertain() {
        if (!draft || busy || dirty) return
        setBusy('uncertain')
        setError('')
        try {
          const data = await request('/uncertain', {
            method: 'POST',
            body: JSON.stringify({ id: draft.id, version: draft.version }),
          })
          const next = toDraft(data.memory)
          setDraft(next)
          setBaseline(next)
          setStale(false)
          setNotice(translate(t, 'notice_marked', null))
          await load()
        } catch (cause) {
          setError(messageFor(cause, t))
          setStale(cause && cause.code === 'version-conflict')
        } finally {
          setBusy(null)
        }
      }

      function confirmDiscard() {
        const action = pendingNavigation.current
        pendingNavigation.current = null
        setModal(null)
        setModalError('')
        if (action) action()
      }

      const matchesCurrentFilters = (memory, status) => {
        if (status && memory.status !== status) return false
        const queryText = q.trim().toLowerCase()
        if (queryText && !memory.content.toLowerCase().includes(queryText)) return false
        if (typeFilter && memory.type !== typeFilter) return false
        if (sceneFilter) {
          if (memory.scope === 'scene' && memory.scene !== sceneFilter) return false
          if (memory.scope === 'specific' && !(memory.specificScenes || []).includes(sceneFilter)) return false
        }
        if (needsFilter && !memory.needsVerification) return false
        return true
      }

      const hasFilters = Boolean(q.trim() || typeFilter || sceneFilter || needsFilter)
      const emptyText = hasFilters
        ? translate(t, 'empty_filtered', null)
        : translate(t, tab === 'confirmed' ? 'empty_confirmed' : 'empty_temporary', null)
      const target = modal && modal.kind === 'delete' ? (baseline || draft) : draft
      const modalBusy = busy === 'confirm' || busy === 'delete'

      const tabButton = (value, label, count) => h(
        'button',
        {
          type: 'button',
          className: 'pm-tab',
          role: 'tab',
          id: `pm-tab-${value}`,
          'aria-controls': 'pm-tabpanel',
          disabled: busy !== null || restorePending,
          tabIndex: tab === value ? 0 : -1,
          'aria-selected': tab === value,
          onClick: () => changeTab(value),
          onKeyDown: event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
            event.preventDefault()
            if (busy || restorePending) return
            const next = event.key === 'Home'
              ? 'confirmed'
              : event.key === 'End'
                ? 'temporary'
                : value === 'confirmed' ? 'temporary' : 'confirmed'
            const canFocus = !(dirty && draft)
            changeTab(next)
            if (canFocus) {
              window.setTimeout(() => document.getElementById(`pm-tab-${next}`)?.focus(), 0)
            }
          },
        },
        `${label} (${count})`,
      )

      const toolbar = h(
        'div',
        { className: 'pm-toolbar' },
        h('input', {
          className: 'pm-input pm-search',
          type: 'search',
          value: q,
          placeholder: translate(t, 'search_placeholder', null),
          'aria-label': translate(t, 'search_aria', null),
          disabled: busy !== null || restorePending,
          onChange: event => setQ(event.target.value),
        }),
        h('select', {
          className: 'pm-select pm-filter',
          value: typeFilter,
          'aria-label': translate(t, 'filter_type_aria', null),
          disabled: busy !== null || restorePending,
          onChange: event => setTypeFilter(event.target.value),
        },
        h('option', { value: '' }, translate(t, 'all_types', null)),
        ...TYPES.map(type => h('option', { key: type, value: type }, typeLabel(type, t)))),
        h('select', {
          className: 'pm-select pm-filter',
          value: sceneFilter,
          'aria-label': translate(t, 'filter_scene_aria', null),
          disabled: busy !== null || restorePending,
          onChange: event => setSceneFilter(event.target.value),
        },
        h('option', { value: '' }, translate(t, 'all_scenes', null)),
        ...scenes.map(scene => h('option', { key: scene, value: scene }, scene))),
        h('label', { className: 'pm-check' },
          h('input', {
            type: 'checkbox',
            checked: tab === 'confirmed' ? needsFilter : false,
            disabled: tab === 'temporary' || busy !== null || restorePending,
            onChange: event => setNeedsFilter(event.target.checked),
          }),
          translate(t, 'only_pending', null)),
      )

      const rows = items.map(item => {
        const chips = [
          h(Chip, { key: 'type', label: typeLabel(item.type, t) }),
          h(Chip, { key: 'scene', label: sceneChipText(item, t) }),
          h(Chip, { key: 'weight', label: translate(t, 'row_weight', { weight: item.weight }) }),
          h(Chip, {
            key: 'confidence',
            label: item.status === 'temporary'
              ? translate(t, 'row_confidence', { confidence: translate(t, 'unconfirmed', null) })
              : translate(t, 'row_confidence', { confidence: `${item.confidence}%` }),
          }),
          h(Chip, {
            key: 'status',
            label: translate(t, item.status === 'temporary' ? 'row_status_temporary' : 'row_status_confirmed', null),
          }),
        ]
        if (item.needsVerification) {
          chips.push(h(Chip, { key: 'pending', label: translate(t, 'pending_badge', null), tone: 'warn' }))
        }
        if (item.sensitive) {
          chips.push(h(Chip, { key: 'sensitive', label: translate(t, 'sensitive_badge', null), tone: 'accent' }))
        }
        if (item.status === 'temporary' && item.expiresAt) {
          chips.push(h(Chip, {
            key: 'expires',
            label: translate(t, 'row_expires', { time: formatTime(item.expiresAt) }),
          }))
        }
        return h(
          'button',
          {
            key: item.id,
            type: 'button',
            className: 'pm-row',
            disabled: busy !== null || restorePending,
            'aria-current': selectedId === item.id ? 'true' : undefined,
            onClick: () => selectItem(item),
          },
          h('div', { className: 'pm-row-content' }, item.content),
          h('div', { className: 'pm-chips' }, ...chips),
        )
      })

      const header = h(
        'header',
        { className: 'pm-header' },
        h('div', { className: 'pm-heading' },
          h('h1', { className: 'pm-title' }, translate(t, 'title', null)),
          h('p', { className: 'pm-subtitle' }, translate(t, 'subtitle', null))),
        h('div', { className: 'pm-header-actions' },
          h(Button, {
            label: translate(t, 'refresh', null),
            variant: 'quiet',
            disabled: loading || busy !== null || restorePending,
            onClick: () => { void load() },
          }),
          h(Button, {
            label: translate(t, 'add', null),
            variant: 'primary',
            disabled: busy !== null || restorePending,
            onClick: newMemory,
          })),
      )

      const tabs = h(
        'div',
        {
          className: 'pm-tabs',
          role: 'tablist',
          'aria-label': translate(t, 'title', null),
        },
        tabButton('confirmed', translate(t, 'tab_confirmed', null), counts.confirmed),
        tabButton('temporary', translate(t, 'tab_temporary', null), counts.temporary),
      )

      const list = h(
        'section',
        { className: 'pm-list', 'aria-label': translate(t, 'list_title', null) },
        h('div', { className: 'pm-list-head' },
          h('h2', { className: 'pm-list-title' }, translate(t, 'list_title', null)),
          h('span', { className: 'pm-list-count' },
            translate(t, 'list_count', { count: items.length }))),
        loadError
          ? h('div', { className: 'pm-load-error' },
            h('p', { className: 'pm-error', role: 'alert' }, loadError),
            h('div', { className: 'pm-actions' },
              h(Button, {
                label: translate(t, 'retry', null),
                onClick: () => { void load() },
              })))
          : null,
        loading && items.length === 0
          ? h('p', { className: 'pm-empty' }, translate(t, 'loading', null))
          : items.length === 0
            ? h('p', { className: 'pm-empty' }, emptyText)
            : h('div', { className: 'pm-rows' }, ...rows),
      )

      const willDropCandidates = Boolean(
        draft
        && editorMode === 'edit'
        && draft.status === 'confirmed'
        && baseline
        && baseline.status === 'confirmed'
        && draft.content !== baseline.content
        && (baseline.linkedCandidateCount || 0) > 0,
      )

      const editor = h(
        'section',
        {
          className: 'pm-editor',
          'data-empty': draft === null && !restorePending ? 'true' : 'false',
          'aria-label': translate(t, 'edit_memory', null),
          ref: editorRef,
          tabIndex: -1,
        },
        draft === null
          ? restorePending
            ? h('div', { className: 'pm-field' },
              restoreError
                ? h('p', { className: 'pm-error', role: 'alert' }, restoreError)
                : h('p', { className: 'pm-empty' }, translate(t, 'restoring', null)),
              restoreError
                ? h('div', { className: 'pm-actions' },
                  h(Button, {
                    label: translate(t, 'retry', null),
                    onClick: () => window.location.reload(),
                  }),
                  h(Button, {
                    label: translate(t, 'discard', null),
                    variant: 'danger',
                    onClick: () => {
                      clearStoredDraft()
                      setRestoreError('')
                      setRestorePending(false)
                    },
                  }))
                : null)
            : h('p', { className: 'pm-empty' }, translate(t, 'select_hint', null))
          : h(
            React.Fragment,
            null,
            h('div', { className: 'pm-editor-head' },
              h('h2', { className: 'pm-editor-title' },
                translate(t, editorMode === 'new' ? 'new_memory' : 'edit_memory', null)),
              h('div', { className: 'pm-editor-badges' },
                h(Chip, {
                  label: translate(t, draft.status === 'temporary' ? 'row_status_temporary' : 'row_status_confirmed', null),
                  tone: 'accent',
                }),
                draft.needsVerification
                  ? h(Chip, { label: translate(t, 'pending_badge', null), tone: 'warn' })
                  : null,
                draft.sensitive
                  ? h(Chip, { label: translate(t, 'sensitive_badge', null), tone: 'accent' })
                  : null,
                dirty
                  ? h(Chip, { label: translate(t, 'unsaved', null), tone: 'warn' })
                  : null)),
            error
              ? h('p', { className: 'pm-error', role: 'alert', style: { marginBottom: 12 } }, error)
              : null,
            stale && draft && draft.id
              ? h('div', { className: 'pm-inline', style: { marginBottom: 12, alignItems: 'flex-start' } },
                h('span', { className: 'pm-modal-warning', style: { flex: '1 1 220px' } },
                  translate(t, 'stale_note', null)),
                h(Button, {
                  label: translate(t, busy === 'reload' ? 'loading' : 'load_latest', null),
                  disabled: busy !== null,
                  onClick: requestLoadLatest,
                }))
              : null,
            draft.status === 'temporary'
              ? h('p', { className: 'pm-hint', style: { marginBottom: 10 } },
                translate(t, 'temporary_note', { days: policy.temporaryTtlDays }))
              : null,
            draft.status === 'confirmed'
              ? h('p', { className: 'pm-hint', style: { marginBottom: 10 } },
                translate(t, 'confirmed_note', {
                  days: policy.confidenceDecayDays,
                  amount: policy.confidenceDecayAmount,
                  threshold: policy.confidenceVerifyThreshold,
                }))
              : null,
            draft.needsVerification
              ? h('p', { className: 'pm-modal-warning', style: { marginBottom: 10 } },
                translate(t, 'pending_note', null))
              : null,
            h('fieldset', { className: 'pm-form', disabled: busy !== null },
              h('div', { className: 'pm-field' },
                h('label', { className: 'pm-label', htmlFor: 'pm-content' },
                  translate(t, 'content_label', null)),
                h('textarea', {
                  id: 'pm-content',
                  className: 'pm-textarea',
                  value: draft.content,
                  placeholder: translate(t, 'content_placeholder', null),
                  onChange: event => setField('content', event.target.value),
                })),
              h('div', { className: 'pm-grid-2' },
                h('div', { className: 'pm-field' },
                  h('label', { className: 'pm-label', htmlFor: 'pm-type' },
                    translate(t, 'type_label', null)),
                  h('select', {
                    id: 'pm-type',
                    className: 'pm-select',
                    value: draft.type,
                    onChange: event => setField('type', event.target.value),
                  }, ...TYPES.map(type => h('option', { key: type, value: type }, typeLabel(type, t))))),
                h('div', { className: 'pm-field' },
                  h('label', { className: 'pm-label', htmlFor: 'pm-scope' },
                    translate(t, 'scope_label', null)),
                  h('select', {
                    id: 'pm-scope',
                    className: 'pm-select',
                    value: draft.scope,
                    onChange: event => setScope(event.target.value),
                  }, ...SCOPES.map(scope => h('option', { key: scope, value: scope }, scopeLabel(scope, t)))),
                  editorMode === 'new'
                    ? h('p', { className: 'pm-hint' }, translate(t, 'scope_new_hint', null))
                    : null)),
              draft.scope === 'scene'
                ? h('div', { className: 'pm-field' },
                  h('label', { className: 'pm-label', htmlFor: 'pm-scene' },
                    translate(t, 'scene_label', null)),
                  h('input', {
                    id: 'pm-scene',
                    className: 'pm-input',
                    type: 'text',
                    value: draft.scene,
                    onChange: event => setField('scene', event.target.value),
                  }))
                : null,
              draft.scope === 'specific'
                ? h('div', { className: 'pm-field' },
                  h('label', { className: 'pm-label', htmlFor: 'pm-specific' },
                    translate(t, 'specific_scenes_label', null)),
                  h('input', {
                    id: 'pm-specific',
                    className: 'pm-input',
                    type: 'text',
                    value: draft.specificScenesText,
                    placeholder: translate(t, 'specific_scenes_placeholder', null),
                    onChange: event => setField('specificScenesText', event.target.value),
                  }))
                : null,
              h('div', { className: 'pm-grid-2' },
                h('div', { className: 'pm-field' },
                  h('label', { className: 'pm-label', htmlFor: 'pm-weight' },
                    translate(t, 'weight_label', null)),
                  h('input', {
                    id: 'pm-weight',
                    className: 'pm-input',
                    type: 'number',
                    min: 0,
                    max: 100,
                    step: 1,
                    value: draft.weight,
                    onChange: event => setField('weight', event.target.value),
                  }),
                  h('p', { className: 'pm-hint' }, translate(t, 'weight_hint', null))),
                h('div', { className: 'pm-field' },
                  h('label', { className: 'pm-label', htmlFor: 'pm-retention' },
                    translate(t, 'retention_label', null)),
                  h('select', {
                    id: 'pm-retention',
                    className: 'pm-select',
                    value: draft.retention,
                    onChange: event => setField('retention', event.target.value),
                  }, ...RETENTIONS.map(value => h('option', { key: value, value }, retentionLabel(value, t)))))),
              h('label', { className: 'pm-checkbox' },
                h('input', {
                  type: 'checkbox',
                  checked: draft.sensitive,
                  onChange: event => setField('sensitive', event.target.checked),
                }),
                translate(t, 'sensitive_label', null))),
            willDropCandidates
              ? h('p', { className: 'pm-modal-warning', style: { marginTop: 10 } },
                translate(t, 'correction_candidates_note', {
                  count: baseline.linkedCandidateCount,
                }))
              : null,
            h('div', { className: 'pm-actions' },
              editorMode === 'new'
                ? h(Button, {
                  label: translate(t, busy === 'save' ? 'saving' : 'save_new', null),
                  variant: 'primary',
                  disabled: busy !== null,
                  onClick: () => { void saveDraft() },
                })
                : h(Button, {
                  label: translate(t, busy === 'save' ? 'saving' : 'save', null),
                  variant: draft.status === 'temporary' ? 'default' : 'primary',
                  disabled: busy !== null || !dirty,
                  onClick: () => { void saveDraft() },
                }),
              editorMode !== 'new' && dirty
                ? h(Button, {
                  label: translate(t, 'reset', null),
                  disabled: busy !== null,
                  onClick: resetDraft,
                })
                : null,
              draft.status === 'temporary'
                ? h(Button, {
                  label: translate(t, 'confirm', null),
                  variant: 'primary',
                  disabled: busy !== null,
                  onClick: openConfirm,
                })
                : null,
              draft.status === 'confirmed' && editorMode !== 'new'
                ? h(Button, {
                  label: translate(t, busy === 'verify' ? 'verifying' : 'verify', null),
                  disabled: busy !== null || dirty,
                  title: dirty ? translate(t, 'pending_requires_save', null) : undefined,
                  onClick: () => { void verifyCurrent() },
                })
                : null,
              draft.status === 'confirmed' && editorMode !== 'new' && editorMode !== null
                ? h(Button, {
                  label: translate(t, busy === 'uncertain' ? 'marking' : 'mark_uncertain', null),
                  disabled: busy !== null || dirty,
                  title: dirty ? translate(t, 'pending_requires_save', null) : undefined,
                  onClick: () => { void markUncertain() },
                })
                : null,
              editorMode !== 'new'
                ? h(Button, {
                  label: translate(t, draft.status === 'temporary' ? 'reject_delete' : 'delete_forever', null),
                  variant: 'danger',
                  disabled: busy !== null,
                  onClick: openDelete,
                })
                : null),
            editorMode !== 'new'
              ? h('div', { className: 'pm-meta' },
                h('div', { className: 'pm-meta-row' },
                  h('span', { className: 'pm-meta-key' }, translate(t, 'status_label', null)),
                  h('span', { className: 'pm-meta-value' },
                    translate(t, draft.status === 'temporary' ? 'row_status_temporary' : 'row_status_confirmed', null))),
                h('div', { className: 'pm-meta-row' },
                  h('span', { className: 'pm-meta-key' }, translate(t, 'confidence_label', null)),
                  h('span', { className: 'pm-meta-value' }, confidenceText(draft, t))),
                h('div', { className: 'pm-meta-row' },
                  h('span', { className: 'pm-meta-key' }, translate(t, 'source_label', null)),
                  h('span', { className: 'pm-meta-value' },
                    sourceLabel(draft.source, t),
                    draft.sourceNote
                      ? h('span', { className: 'pm-meta-quote' },
                        translate(t, 'source_quote', { note: draft.sourceNote }))
                      : null)),
                h('div', { className: 'pm-meta-row' },
                  h('span', { className: 'pm-meta-key' }, translate(t, 'created_label', null)),
                  h('span', { className: 'pm-meta-value' }, formatTime(draft.createdAt))),
                h('div', { className: 'pm-meta-row' },
                  h('span', { className: 'pm-meta-key' }, translate(t, 'last_confirmed_label', null)),
                  h('span', { className: 'pm-meta-value' }, formatTime(draft.lastConfirmedAt))),
                h('div', { className: 'pm-meta-row' },
                  h('span', { className: 'pm-meta-key' }, translate(t, 'last_accessed_label', null)),
                  h('span', { className: 'pm-meta-value' },
                    draft.lastAccessedAt ? formatTime(draft.lastAccessedAt) : translate(t, 'never_accessed', null))),
                h('div', { className: 'pm-meta-row' },
                  h('span', { className: 'pm-meta-key' }, translate(t, 'last_modified_label', null)),
                  h('span', { className: 'pm-meta-value' }, formatTime(draft.lastModifiedAt))),
                draft.status === 'temporary'
                  ? h('div', { className: 'pm-meta-row' },
                    h('span', { className: 'pm-meta-key' }, translate(t, 'expires_label', null)),
                    h('span', { className: 'pm-meta-value' }, formatTime(draft.expiresAt)))
                  : null,
                draft.relatedMemoryId
                  ? h('div', { className: 'pm-meta-row' },
                    h('span', { className: 'pm-meta-key' }, translate(t, 'related_label', null)),
                    h('span', { className: 'pm-meta-value' },
                      draft.relatedMemoryContent || translate(t, 'not_set', null)))
                  : null,
                h('div', { className: 'pm-meta-row' },
                  h('span', { className: 'pm-meta-key' }, translate(t, 'linked_label', null)),
                  h('span', { className: 'pm-meta-value' }, String(draft.linkedCandidateCount || 0))))
              : null,
          ),
      )

      const footerFor = () => {
        if (!modal) return null
        if (modal.kind === 'confirm') {
          return [
            h(Button, {
              key: 'cancel',
              label: translate(t, 'cancel', null),
              disabled: busy !== null,
              onClick: closeModal,
            }),
            h(Button, {
              key: 'confirm',
              label: translate(t, busy === 'confirm' ? 'confirming' : 'confirm', null),
              variant: 'primary',
              disabled: busy !== null,
              onClick: () => { void confirmCandidate() },
            }),
          ]
        }
        if (modal.kind === 'delete') {
          return [
            h(Button, {
              key: 'cancel',
              label: translate(t, 'cancel', null),
              disabled: busy !== null,
              onClick: closeModal,
            }),
            h(Button, {
              key: 'delete',
              label: translate(t, busy === 'delete' ? 'deleting' : (
                baseline && baseline.status === 'temporary' ? 'confirm_delete_temporary' : 'confirm_delete'
              ), null),
              variant: 'danger',
              disabled: busy !== null,
              onClick: () => { void deleteCurrent() },
            }),
          ]
        }
        return [
          h(Button, {
            key: 'cancel',
            label: translate(t, 'cancel', null),
            onClick: closeModal,
          }),
          h(Button, {
            key: 'discard',
            label: translate(t, 'discard_continue', null),
            variant: 'danger',
            onClick: confirmDiscard,
          }),
        ]
      }

      const modalBody = () => {
        if (!modal) return null
        if (modal.kind === 'discard') {
          return h(React.Fragment, null,
            h('p', { className: 'pm-modal-copy' }, translate(t, 'discard_description', null)))
        }
        if (modal.kind === 'confirm') {
          return h(React.Fragment, null,
            h('p', { className: 'pm-modal-copy' }, translate(t, 'confirm_description', null)),
            h('div', { className: 'pm-summary' },
              h(SummaryRow, { label: translate(t, 'confirm_content', null), value: draft.content }),
              h(SummaryRow, { label: translate(t, 'type_label', null), value: typeLabel(draft.type, t) }),
              h(SummaryRow, { label: translate(t, 'confirm_scope', null), value: scopeDescription(draft, t) }),
              h(SummaryRow, {
                label: translate(t, 'sensitive_label', null),
                value: translate(t, draft.sensitive ? 'yes' : 'no', null),
              }),
              h(SummaryRow, {
                label: translate(t, 'confirm_retention', null),
                value: retentionLabel(draft.retention, t),
              }),
              h(SummaryRow, {
                label: translate(t, 'confirm_weight', null),
                value: String(draft.weight),
              })),
            draft.relatedMemoryId
              ? h('p', { className: 'pm-modal-warning' },
                translate(t, 'confirm_replaces_note', {
                  content: draft.relatedMemoryContent || translate(t, 'not_set', null),
                }))
              : null,
            dirty
              ? h('p', { className: 'pm-modal-warning' }, translate(t, 'confirm_unsaved_note', null))
              : null)
        }
        if (modal.kind === 'delete') {
          const targetDraft = target || draft
          const linked = targetDraft.linkedCandidateCount || 0
          return h(React.Fragment, null,
            h('p', { className: 'pm-modal-copy' }, translate(t, 'delete_description', null)),
            h('div', { className: 'pm-summary' },
              h(SummaryRow, { label: translate(t, 'confirm_content', null), value: targetDraft.content }),
              h(SummaryRow, { label: translate(t, 'type_label', null), value: typeLabel(targetDraft.type, t) }),
              h(SummaryRow, { label: translate(t, 'confirm_scope', null), value: scopeDescription(targetDraft, t) }),
              h(SummaryRow, {
                label: translate(t, 'sensitive_label', null),
                value: translate(t, targetDraft.sensitive ? 'yes' : 'no', null),
              }),
              h(SummaryRow, { label: translate(t, 'confirm_weight', null), value: String(targetDraft.weight) }),
              h(SummaryRow, { label: translate(t, 'linked_label', null), value: String(linked) })),
            h('p', { className: 'pm-modal-copy' },
              linked > 0
                ? translate(t, 'delete_impact_related', { count: linked })
                : translate(t, 'delete_impact_none', null)),
            targetDraft.status === 'temporary' && targetDraft.relatedMemoryId
              ? h('p', { className: 'pm-modal-warning' }, translate(t, 'delete_candidate_note', null))
              : null,
            dirty
              ? h('p', { className: 'pm-modal-warning' }, translate(t, 'delete_unsaved_note', null))
              : null)
        }
        return null
      }

      const modalTitle = modal
        ? modal.kind === 'confirm'
          ? translate(t, 'confirm_title', null)
          : modal.kind === 'delete'
            ? translate(t, target && target.status === 'temporary'
              ? 'delete_title_temporary'
              : 'delete_title_confirmed', null)
            : translate(t, 'discard_title', null)
        : ''

      return h(
        'div',
        { className: 'pm-page' },
        h('style', null, STYLE),
        header,
        tabs,
        toolbar,
        notice
          ? h('div', { className: 'pm-notice', role: 'status', 'aria-live': 'polite' }, notice)
          : null,
        h('div', {
          className: 'pm-content',
          id: 'pm-tabpanel',
          role: 'tabpanel',
          'aria-labelledby': tab === 'confirmed' ? 'pm-tab-confirmed' : 'pm-tab-temporary',
        }, list, editor),
        modal
          ? h(Modal, {
            title: modalTitle,
            onClose: closeModal,
            busy: modalBusy,
            error: modalError,
            footer: footerFor(),
          }, modalBody())
          : null,
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, { zh, en }),
          'personal-memory: dictionaries',
        )
        const t = ctx.locale.bind(NS)

        ctx.effect(
          () => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register(
            {
              name: 'sidebar.panellist',
              id: 'personal-memory',
              order: 30,
              locale: NS,
              label: () => translate(t, 'panel', null),
            },
            PanelIcon,
          )),
          'personal-memory: sidebar entry',
        )

        ctx.effect(
          () => ctx.slots.inject('main', () => ctx.slots.register(
            {
              name: 'main',
              key: 'personal-memory',
              locale: NS,
            },
            MemoryPage,
          )),
          'personal-memory: management page',
        )
      },
    }
  },
})
