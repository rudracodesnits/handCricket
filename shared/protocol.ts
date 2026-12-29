export const timing = {
  lead: 450,
  countdown: 3000,
  capture: 1100,
  grace: 180,
  reveal: 1850,
  break: 4000,
  prepare: 30000,
}
export type Phase =
  'lobby' | 'toss' | 'prepare' | 'countdown' | 'capture' | 'reveal' | 'break' | 'complete' | 'paused'
export interface Player {
  name: string
  connected: boolean
  camera: boolean
  ready: boolean
  neutral: boolean
}
export interface Ball {
  id: string
  choices: number[]
  runs: number
}
export interface Score {
  runs: number
  wickets: number
  balls: Ball[]
}
export interface State {
  code: string
  players: Player[]
  phase: Phase
  round: string
  show: number
  until: number
  toss: number
  batter: number
  innings: number
  scores: Score[]
  message: string
  link: string
}
export type Signal = {
  link: string
  description?: RTCSessionDescriptionInit
  candidate?: RTCIceCandidateInit
}
export type Session = { code: string; token: string; seat: number }
export interface Incoming {
  ice: (reply:(servers:RTCIceServer[])=>void)=>void
  enter: (request: { name?: string; code?: string; token?: string }) => void
  leave: () => void
  clock: (callback: (now: number) => void) => void
  camera: (enabled: boolean) => void
  ready: (enabled: boolean, reply: (accepted: boolean) => void) => void
  choose: (role: 'bat' | 'bowl') => void
  fist: (round: string, neutral: boolean) => void
  lock: (round: string, value: number) => void
  signal: (data: Signal) => void
  relink: () => void
}
export interface Outgoing {
  joined: (session: Session) => void
  state: (state: State) => void
  problem: (reason: string, closed: boolean) => void
  signal: (data: Signal) => void
}
export const sharesVideo = (phase: Phase) =>
  ['lobby', 'toss', 'reveal', 'break', 'complete'].includes(phase)
