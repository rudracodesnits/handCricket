import test from 'node:test'
import assert from 'node:assert/strict'
import { Match, score } from '../server/match.ts'
import { timing } from '../shared/protocol.ts'
test('all 36 number pairs', () => {
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) assert.equal(score(a, b), a === b ? 0 : a)
})
function setup() {
  const m = new Match('ABCDEF'),
    s = m.state
  s.players = [0, 1].map((i) => ({
    name: 'Player' + i,
    connected: true,
    ready: false,
    camera: true,
    neutral: false,
  }))
  m.ready(0, true)
  m.ready(1, true)
  assert.ok(!m.choose(1 - s.toss, 'bat'))
  m.choose(s.toss, s.toss ? 'bowl' : 'bat')
  return m
}
function start(m: Match) {
  const s = m.state
  m.fist(0, s.round, true)
  m.fist(1, s.round, true)
  assert.equal(s.phase, 'countdown')
  assert.ok(!m.lock(0, s.round, 2))
  s.show = Date.now()
  s.until = s.show
  m.tick()
}
function deliver(m: Match, a: number, b: number) {
  start(m)
  const s = m.state
  m.lock(0, s.round, a)
  assert.ok(m.lock(1, s.round, b))
  assert.ok(!m.lock(1, s.round, b))
  s.until = Date.now()
  m.tick()
}
for (const chase of [0, 4, 6])
  test('ten wickets, innings switch and chase ' + chase, () => {
    const m = setup(),
      s = m.state
    deliver(m, 4, 2)
    for (let i = 0; i < 10; i++) deliver(m, 6, 6)
    assert.equal(s.scores[0].wickets, 10)
    assert.equal(s.batter, 1)
    assert.equal(s.phase, 'break')
    s.until = Date.now()
    m.tick()
    if (chase) deliver(m, 1, chase)
    if (chase <= 4) for (let i = 0; i < 10; i++) deliver(m, 2, 2)
    assert.equal(s.phase, 'complete')
    assert.equal(s.message, chase === 4 ? 'Tie game' : chase === 6 ? 'Player1 wins!' : 'Player0 wins!')
    m.ready(1, true)
    m.ready(0, true)
    assert.equal(s.phase, 'toss')
    assert.equal(s.scores[0].runs, 0)
  })
test('private first lock immutable, invalid and stale locks ignored', () => {
  const m = setup(),
    s = m.state
  start(m)
  const before = JSON.stringify(s)
  m.lock(0, 'old', 3)
  for (const n of [-1, 0, 7, 1.5, NaN]) m.lock(0, s.round, n)
  m.lock(0, s.round, 5)
  m.lock(0, s.round, 2)
  assert.equal(JSON.stringify(s), before)
  m.lock(1, s.round, 2)
  assert.equal(s.scores[0].runs, 5)
})
test('late lock, cancelled delivery, fresh id and stall pause', () => {
  const m = setup(),
    s = m.state
  for (let i = 0; i < 3; i++) {
    start(m)
    const id = s.round
    m.lock(0, id, 3)
    s.show -= timing.capture + timing.grace + 1
    assert.ok(!m.lock(1, id, 3))
    s.until = Date.now()
    m.tick()
    if (i < 2) assert.notEqual(id, s.round)
    assert.equal(s.scores[0].balls.length, 0)
  }
  assert.equal(s.phase, 'paused')
})
