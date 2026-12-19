import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const fakeReact = {
  Fragment: Symbol('Fragment'),
  createElement: () => null,
  useState: () => { throw new Error('component was not rendered in this test') },
  useEffect: () => { throw new Error('component was not rendered in this test') },
  useRef: () => { throw new Error('component was not rendered in this test') },
  useCallback: () => { throw new Error('component was not rendered in this test') },
}

test('client module registers the sidebar entry and main page with complete dictionaries', async () => {
  let definition
  let dictionaries
  const registrations = []
  globalThis.window = {
    __ModuleLoader__: {
      load(value) {
        definition = value
      },
    },
  }
  try {
    await import(`${new URL('../client.js', import.meta.url).href}?client-test`)
  } finally {
    delete globalThis.window
  }
  assert.equal(definition.id, '@local/dsh-personal-memory')
  const plugin = definition.factory(name => {
    if (name === 'react') return fakeReact
    throw new Error(`unexpected client require: ${name}`)
  })
  assert.deepEqual(plugin.inject, ['slots', 'locale'])
  const ctx = {
    effect(fn) {
      return fn()
    },
    locale: {
      register(_namespace, value) {
        dictionaries = value
        return () => {}
      },
      bind() {
        return key => dictionaries.zh[key] ?? key
      },
    },
    slots: {
      inject(_name, callback) {
        callback()
        return () => {}
      },
      register(options, component) {
        registrations.push({ options, component })
        return () => {}
      },
    },
  }
  plugin.apply(ctx)
  assert.equal(registrations.length, 2)
  const sidebar = registrations.find(entry => entry.options.name === 'sidebar.panellist')
  const main = registrations.find(entry => entry.options.name === 'main')
  assert.equal(sidebar.options.id, 'personal-memory')
  assert.equal(sidebar.options.order, 30)
  assert.equal(sidebar.options.label(), '记忆管理')
  assert.equal(main.options.key, 'personal-memory')
  assert.equal(typeof sidebar.component, 'function')
  assert.equal(typeof main.component, 'function')
  assert.deepEqual(Object.keys(dictionaries.zh).sort(), Object.keys(dictionaries.en).sort())

  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  const keys = new Set()
  for (const match of source.matchAll(/translate\(t, '([^']+)'/gu)) keys.add(match[1])
  for (const key of keys) {
    assert.equal(typeof dictionaries.zh[key], 'string', `missing zh dictionary key: ${key}`)
    assert.equal(typeof dictionaries.en[key], 'string', `missing en dictionary key: ${key}`)
  }
  for (const type of ['fact', 'preference', 'experience', 'ongoing', 'boundary', 'growth']) {
    assert.equal(typeof dictionaries.zh[`type_${type}`], 'string')
  }
  for (const scope of ['general', 'scene', 'specific']) {
    assert.equal(typeof dictionaries.zh[`scope_${scope}`], 'string')
  }
  for (const retention of ['long_term', 'natural']) {
    assert.equal(typeof dictionaries.zh[`retention_${retention}`], 'string')
  }
  for (const sourceCode of [
    'manual', 'explicit', 'instruction', 'observation', 'suggestion',
    'manual_correction', 'assistant_correction',
  ]) {
    assert.equal(typeof dictionaries.zh[`source_${sourceCode}`], 'string')
  }
  assert.match(source, /beforeunload/)
  assert.match(source, /sessionStorage/)
  assert.match(source, /pm-tabpanel/)
  assert.match(source, /load_latest/)
})

test('browser and host bundle declarations use the same package identity', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
  const client = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  const host = await readFile(new URL('../index.js', import.meta.url), 'utf8')
  assert.equal(pkg.name, '@local/dsh-personal-memory')
  assert.equal(pkg.exports['./client'], './client.js')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.equal(pkg.engines.dsh, '^0.3.0-rc.3')
  assert.match(client, /id: '@local\/dsh-personal-memory'/)
  assert.match(host, /export function apply/)
})
