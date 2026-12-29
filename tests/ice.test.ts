import test from 'node:test'
import assert from 'node:assert/strict'
import { meteredRelay } from '../server/ice.ts'

test('Metered limits lifetime and sends only temporary TURN credentials to peers', async t => {
  const request = t.mock.method(globalThis, 'fetch', async (url: URL, init: RequestInit) => {
    assert.equal(url.hostname, 'test.metered.live')
    assert.equal(url.searchParams.get('secretKey'), 'test-only')
    assert.equal(init.method, 'POST')
    assert.equal(JSON.parse(String(init.body)).expiryInSeconds, 1800)
    return Response.json({ username: 'seat', password: 'temporary', apiKey: 'private' })
  })
  assert.deepEqual(await meteredRelay('test.metered.live.example.org', 'test-only'), [])
  const result = await meteredRelay('test.metered.live', 'test-only')
  assert.equal(request.mock.callCount(), 1)
  assert.equal(result[0].credential, 'temporary')
  assert.ok(result[0].urls.includes('turns:global.relay.metered.ca:443?transport=tcp'))
  assert.doesNotMatch(JSON.stringify(result), /private|test-only/)
})

test('Metered quota failure leaves direct connections available', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 429 }))
  assert.deepEqual(await meteredRelay('test.metered.live', 'test-only'), [])
})
