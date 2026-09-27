import assert from 'node:assert/strict'
import { MutationObserver, QueryObserver } from '@tanstack/query-core'
import { createCaptureClient, failed, pending } from './capture-client.ts'

const tick = () => new Promise((r) => setTimeout(r, 20))

// Writes never reach their mutationFn — "Mark as done" in the gallery must not insert.
{
  const qc = createCaptureClient([])
  let wrote = false
  const m = new MutationObserver(qc, { mutationFn: async () => { wrote = true } })
  await m.mutate().catch(() => {})
  assert.equal(wrote, false, 'mutationFn ran inside a capture sandbox')
}

// Seeded data shows; a hook with no `enabled` of its own never fetches the real thing.
{
  const qc = createCaptureClient([[['sanity', 'x'], { title: 'cms' }]])
  let fetched = 0
  const o = new QueryObserver(qc, { queryKey: ['user-progress'], queryFn: async () => { fetched++; return 'real' } })
  const unsub = o.subscribe(() => {})
  await tick()
  assert.equal(fetched, 0, 'unseeded user state was fetched')
  assert.deepEqual(qc.getQueryData(['sanity', 'x']), { title: 'cms' })
  unsub()
}

// pending/failed put a key into the state their names promise, even over seeded data.
{
  const qc = createCaptureClient([[['k'], 'seeded']])
  pending(qc, ['k'])
  await tick()
  const s = qc.getQueryState(['k'])
  assert.equal(s.status, 'pending')
  assert.equal(s.fetchStatus, 'fetching')

  failed(qc, ['e'])
  await tick()
  assert.equal(qc.getQueryState(['e']).status, 'error')
}

console.log('capture-client: checks passed')
