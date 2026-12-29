import { randomInt, randomUUID } from 'node:crypto'
import { timing, type State, type Phase } from '../shared/protocol.ts'
const scores = () => [0, 1].map(() => ({ runs: 0, wickets: 0, balls: [] }))
export function score(a: number, b: number) {
  return a === b ? 0 : a
}

export class Match {
  state: State
  private choices = new Map<number, number>()
  private failures = 0
  private resume: Phase = 'lobby'
  constructor(code: string) {
    this.state = {
      code,
      players: [],
      phase: 'lobby',
      round: '',
      show: 0,
      until: 0,
      toss: -1,
      batter: -1,
      innings: 0,
      scores: scores(),
      message: '',
      link: randomUUID(),
    }
  }
  private phase(phase: Phase, message = '', duration = 0) {
    const s = this.state
    s.phase = phase
    s.message = message
    s.until = duration ? Date.now() + duration : 0
  }
  private prepare(message = '') {
    this.choices.clear()
    this.state.players.forEach((p) => (p.neutral = false))
    this.state.round = randomUUID()
    this.phase('prepare', message, timing.prepare)
  }
  pause(reason: string) {
    const s = this.state
    // Before a toss, a tab switch or camera retry only affects that seat.
    if (s.phase === 'lobby' || s.phase === 'complete' || s.phase === 'paused') {
      for (const p of s.players) if (!p.connected || !p.camera) p.ready = false
      return
    }
    s.players.forEach((p) => {
      p.ready = false
      p.neutral = false
    })
    this.choices.clear()
    this.resume = s.batter < 0 ? 'toss' : 'prepare'
    this.phase('paused', reason)
  }
  ready(i: number, value: boolean) {
    const s = this.state,
      p = s.players[i]
    if (!['lobby', 'paused', 'complete'].includes(s.phase) || !p.camera || typeof value !== 'boolean')
      return false
    p.ready = value
    if (s.players.length === 2 && s.players.every((x) => x.connected && x.ready && x.camera)) {
      if (s.phase === 'paused') {
        if (this.resume === 'toss') this.phase('toss')
        else this.next()
      } else {
        Object.assign(s, {
          innings: 0,
          scores: scores(),
          toss: randomInt(2),
          batter: -1,
          round: '',
          show: 0,
        })
        this.phase('toss')
      }
      this.failures = 0
    }
    return true
  }
  choose(i: number, role: string) {
    const s = this.state
    if (s.phase !== 'toss' || i !== s.toss || !['bat', 'bowl'].includes(role)) return false
    s.batter = role === 'bat' ? i : 1 - i
    this.prepare()
    return true
  }
  fist(i: number, id: string, neutral: boolean) {
    const s = this.state
    if (
      s.phase !== 'prepare' ||
      s.round !== id ||
      typeof neutral !== 'boolean' ||
      s.players[i].neutral === neutral
    )
      return false
    s.players[i].neutral = neutral
    if (s.players.every((p) => p.neutral)) {
      this.phase('countdown', '', timing.lead + timing.countdown)
      s.show = s.until
    }
    return true
  }
  lock(i: number, id: string, value: number) {
    const s = this.state,
      now = Date.now()
    if (
      !s.players[i]?.connected ||
      id !== s.round ||
      !Number.isInteger(value) ||
      value < 1 ||
      value > 6 ||
      !['countdown', 'capture'].includes(s.phase) ||
      now < s.show ||
      now >= s.show + timing.capture + timing.grace ||
      this.choices.has(i)
    )
      return false
    this.choices.set(i, value)
    // A single lock never mutates the public snapshot.
    if (this.choices.size !== 2) return false
    const choices = [this.choices.get(0)!, this.choices.get(1)!]
    const runs = score(choices[s.batter], choices[1 - s.batter])
    const current = s.scores[s.innings]
    current.runs += runs
    if (!runs) current.wickets++
    current.balls.push({ id, choices, runs })
    this.failures = 0
    this.choices.clear()
    this.phase(
      'reveal',
      !runs ? 'OUT!' : runs === 6 ? 'SIX!' : runs === 4 ? 'FOUR!' : '+' + runs + ' runs',
      timing.reveal,
    )
    return true
  }
  private next() {
    const s = this.state,
      [a, b] = s.scores
    if (s.innings === 1 && (b.runs > a.runs || b.wickets === 10)) {
      s.players.forEach((p) => (p.ready = false))
      const winner = b.runs > a.runs ? s.batter : 1 - s.batter
      this.phase('complete', a.runs === b.runs ? 'Tie game' : s.players[winner].name + ' wins!')
    } else if (!s.innings && a.wickets === 10) {
      s.innings = 1
      s.batter = 1 - s.batter
      this.phase('break', 'Target ' + (a.runs + 1), timing.break)
    } else this.prepare()
  }
  tick() {
    const s = this.state
    if (!s.until || Date.now() < s.until) return false
    switch (s.phase) {
      case 'countdown':
        this.phase('capture')
        s.until = s.show + timing.capture + timing.grace
        break
      case 'capture':
      case 'prepare':
        if (++this.failures >= 3) this.pause('Three missed deliveries. Check your camera and ready up.')
        else this.prepare(s.phase === 'capture' ? 'No stable pair · Replay' : 'Fist timeout · Replay')
        break
      case 'reveal':
        this.next()
        break
      case 'break':
        this.prepare()
        break
      default:
        return false
    }
    return true
  }
}
