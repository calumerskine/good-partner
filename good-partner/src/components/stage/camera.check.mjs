// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/stage/camera.check.mjs
// The table's camera maths. A region at rest must sit on whole screens (no sub-pixel
// drift after a move), and a pan must start and end exactly on its regions.
import assert from 'node:assert/strict'
import test from 'node:test'
import { cameraAt, panAt, worldTransform } from './camera.ts'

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
