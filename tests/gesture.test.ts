import test from 'node:test'
import assert from 'node:assert/strict'
import { classify, Stability } from '../src/camera/gesture.ts'
function hand(mask: string) {
  const points = [
    [0, 0],
    [-0.06, 0.04],
    [-0.11, 0.07],
    ...(mask[0] === '1'
      ? [
          [-0.21, 0.08],
          [-0.31, 0.09],
        ]
      : [
          [-0.07, 0.1],
          [-0.01, 0.11],
        ]),
  ]
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.06
    points.push(
      [x, 0.18],
      [x, 0.26],
      ...(mask[i + 1] === '1'
        ? [
            [x, 0.32],
            [x, 0.38],
          ]
        : [
            [x + 0.035, 0.22],
            [x, 0.16],
          ]),
    )
  }
  return points.map(([x, y]) => ({ x: x + 0.5, y: 0.5 - y, z: 0 }))
}
for (let bits = 0; bits < 32; bits++) {
  const mask = bits.toString(2).padStart(5, '0')
  const expected = bits === 16 ? 6 : (mask.match(/1/g) ?? []).length
  test('finger combination ' + mask + ' on both hands and rotated', () => {
    const p = hand(mask)
    for (const h of [
      p,
      p.map((a) => ({ ...a, x: 1 - a.x })),
      p.map((a) => ({ x: a.y, y: 1 - a.x, z: 0 })),
    ])
      assert.equal(classify([h]).value, expected)
  })
}
test('ambiguous, small, missing and transitional', () => {
  const h = hand('01100')
  for (const hands of [[], [h, h], [h.map((a) => ({ ...a, x: a.x / 3, y: a.y / 3 }))]])
    assert.equal(classify(hands).value, null)
  h[8] = { x: 0.49, y: 0.17, z: 0 }
  assert.equal(classify([h]).value, null)
})
test('stability rejects single frames, gaps, flicker and duplicates', () => {
  const s = new Stability()
  for (const [i, n] of [2, 1, null, 2, 2, 2].entries())
    assert.equal(s.sample('a', n, i * 60).first, false)
  assert.ok(s.sample('a', 2, 390).first)
  assert.equal(s.sample('a', 2, 450).first, false)
  assert.equal(s.sample('b', 2, 510).stable, null)
  assert.equal(s.sample('b', 2, 890).stable, null)
})
test('slow video confirms three matching samples but resets after a stalled frame', () => {
  const s = new Stability()
  assert.equal(s.sample('preview', 6, 0).stable, null)
  assert.equal(s.sample('preview', 6, 200).stable, null)
  assert.equal(s.sample('preview', 6, 425).stable, 6)
  assert.equal(s.sample('preview', 6, 900).stable, null)
  assert.equal(s.sample('preview', 6, 1100).stable, null)
  assert.equal(s.sample('preview', null, 1300).stable, null)
  assert.equal(s.sample('preview', 6, 1500).stable, null)
})
