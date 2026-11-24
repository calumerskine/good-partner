// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/stage/camera.check.mjs
// The table's camera maths. A region at rest must sit on whole screens (no sub-pixel
// drift after a move), and a pan must start and end exactly on its regions.
import assert from 'node:assert/strict'
import test from 'node:test'
import { cameraAt, panAt, pullOutAt, worldTransform } from './camera.ts'

const size = { w: 390, h: 844 }

test('the camera centres on a region', () => {
  assert.deepEqual(cameraAt({ col: 0, row: 0 }, size), { x: 195, y: 422, k: 1 })
  assert.deepEqual(cameraAt({ col: 1, row: 0 }, size), { x: 585, y: 422, k: 1 })
})

test('at rest on a region the world is translated by whole screens', () => {
  assert.deepEqual(worldTransform(cameraAt({ col: 0, row: 1 }, size), size), {
    translateX: 0,
    translateY: -844,
    scale: 1,
  })
})

test('a pan starts and ends exactly on its regions and pulls out between', () => {
  const a = cameraAt({ col: 0, row: 0 }, size)
  const b = cameraAt({ col: 1, row: 0 }, size)
  assert.deepEqual(panAt(a, b, 0, 0.04), a)
  assert.deepEqual(panAt(a, b, 1, 0.04), b)
  assert.ok(Math.abs(panAt(a, b, 0.5, 0.04).k - 0.96) < 1e-9)
})

test('a region to the left of the origin sits one screen left', () => {
  assert.deepEqual(worldTransform(cameraAt({ col: -1, row: 0 }, size), size), {
    translateX: 390,
    translateY: 0,
    scale: 1,
  })
})

test('a zoomed camera keeps its world point at the screen centre', () => {
  const c = { x: 585, y: 422, k: 0.5 }
  const t = worldTransform(c, size)
  // world point (x, y), scaled about the origin then translated, lands on the centre
  assert.equal(c.x * t.scale + t.translateX, size.w / 2)
  assert.equal(c.y * t.scale + t.translateY, size.h / 2)
})

// The finale's pull-out (`celebrate-program`, 0–1100 ms): out over the whole
// table to the point between Today and the board at half zoom, then in.
const shape = { out: 560, in: 540, k: 0.5 }
const ease = [0.37, 0, 0.63, 1]

test('the pull-out starts on its region and ends on its target, at rest', () => {
  const a = cameraAt({ col: 0, row: 0 }, size)
  const b = cameraAt({ col: 0, row: 1 }, size)
  assert.deepEqual(pullOutAt(a, a, b, 0, shape, ease), a)
  assert.deepEqual(pullOutAt(a, a, b, 1, shape, ease), b)
})

test('at the turn the camera is between the two regions, pulled right out', () => {
  const a = cameraAt({ col: 0, row: 0 }, size)
  const b = cameraAt({ col: 0, row: 1 }, size)
  const mid = pullOutAt(a, a, b, 560 / 1100, shape, ease)
  assert.equal(mid.x, 195)
  assert.ok(Math.abs(mid.y - 844) < 1e-6)
  assert.ok(Math.abs(mid.k - 0.5) < 1e-6)
})

test('a pull-out begun on the board still frames Today and the board', () => {
  // Day 20: the week has already dropped the camera to the board.
  const today = cameraAt({ col: 0, row: 0 }, size)
  const board = cameraAt({ col: 0, row: 1 }, size)
  const mid = pullOutAt(board, today, board, 560 / 1100, shape, ease)
  assert.ok(Math.abs(mid.y - 844) < 1e-6)
  assert.deepEqual(pullOutAt(board, today, board, 1, shape, ease), board)
})
