type Point = { x: number; y: number; z: number }
export const gestures = [
  ['00000', 'Closed fist'],
  ['01000', 'Any one except thumb'],
  ['01100', 'Any two'],
  ['01110', 'Any three'],
  ['01111', 'Any four'],
  ['11111', 'All five'],
  ['10000', 'Thumb only'],
] as const
export const thresholds = {
  size: 0.105,
  straight: 0.72,
  folded: 0.44,
  thumbOpen: 0.94,
  thumbClosed: 0.79,
  stable: 200,
  // A 5 fps camera needs 200 ms between samples, plus inference jitter.
  // Still require three consecutive matching frames and reset after stalls.
  gap: 350,
}
const sub = (a: Point, b: Point) => [a.x - b.x, a.y - b.y, a.z - b.z]
const dist = (a: Point, b: Point) => Math.hypot(...sub(a, b))
function alignment(a: Point, b: Point, c: Point) {
  const u = sub(b, a),
    v = sub(c, b)
  return u.reduce((s, x, i) => s + x * v[i], 0) / (Math.hypot(...u) * Math.hypot(...v))
}
export type Reading = { value: number | null; hint: string }
const invalid = (hint: string): Reading => ({ value: null, hint })
export function classify(hands: Point[][], aspect = 1): Reading {
  if (!hands.length) return invalid('No hand detected')
  if (hands.length !== 1) return invalid('Show one hand')
  const p = hands[0].map(({ x, y, z }) => ({ x, y: y / aspect, z }))
  if (p.length !== 21 || p.some((a) => !Number.isFinite(a.x + a.y + a.z))) return invalid('Hold steady')
  const width = dist(p[5], p[17]),
    height = dist(p[0], p[9])
  if (Math.max(width, height) < thresholds.size) return invalid('Move closer')
  if (hands[0].some(({ x, y }) => x < 0 || x > 1 || y < 0 || y > 1))
    return invalid('Fit your hand inside the frame')
  // Projected palm area rejects edge-on views while allowing roll and either hand.
  const [x, y] = sub(p[5], p[17]),
    [u, v] = sub(p[9], p[0])
  if (!width || !height || Math.abs(x * v - y * u) < 0.33 * width * height)
    return invalid('Face palm toward camera')
  const spread = dist(p[4], p[5]) / width
  const thumb =
    spread > thresholds.thumbOpen &&
    alignment(p[2], p[3], p[4]) > 0.65 &&
    dist(p[4], p[17]) > 1.32 * width
      ? '1'
      : spread < thresholds.thumbClosed || dist(p[4], p[17]) < width
        ? '0'
        : '?'
  let mask = thumb
  for (const base of [5, 9, 13, 17]) {
    const [mcp, pip, dip, tip] = p.slice(base, base + 4)
    const bend = Math.min(alignment(mcp, pip, dip), alignment(pip, dip, tip))
    const reach = (dist(tip, p[0]) - dist(pip, p[0])) / height
    mask +=
      bend > thresholds.straight && reach > 0.14
        ? '1'
        : bend < thresholds.folded && reach < 0.1
          ? '0'
          : '?'
  }
  if (thumb === '?') return invalid('Spread your thumb out or tuck it against your palm')
  if (mask.includes('?')) return invalid('Fully straighten or fold each finger')
  const value = mask === '10000' ? 6 : [...mask].filter((digit) => digit === '1').length
  return { value, hint: value ? 'Gesture recognized' : 'Ready to play' }
}
export class Stability {
  private key = ''
  private value: number | null = null
  private since = 0
  private last = 0
  private count = 0
  private emitted = false
  sample(key: string, value: number | null, time: number) {
    if (
      key !== this.key ||
      value !== this.value ||
      time - this.last > thresholds.gap ||
      time <= this.last
    ) {
      this.count = 0
      this.since = time
      this.value = value
      if (key !== this.key) this.emitted = false
      this.key = key
    }
    this.last = time
    const stable = ++this.count >= 3 && time - this.since >= thresholds.stable ? value : null
    const first = stable !== null && !this.emitted
    if (first) this.emitted = true
    return { stable, first }
  }
}
