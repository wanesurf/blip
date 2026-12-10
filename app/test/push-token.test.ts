import assert from 'node:assert/strict'
import { test } from 'node:test'

import { tokenWatch } from '../src/lib/push-token.ts'

test('the echo of reading the token is not a change', () => {
  const changed = tokenWatch()
  assert.equal(changed('a'), false)
  assert.equal(changed('a'), false)
  assert.equal(changed('a'), false)
})

test('a new token is a change, once', () => {
  const changed = tokenWatch()
  changed('a')
  assert.equal(changed('b'), true)
  assert.equal(changed('b'), false)
  assert.equal(changed('a'), true)
})

test('an announcement with no token changes nothing', () => {
  const changed = tokenWatch()
  changed('a')
  assert.equal(changed(undefined), false)
  assert.equal(changed('a'), false)
})
