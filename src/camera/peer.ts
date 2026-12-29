import type { Socket } from 'socket.io-client'
import {
  sharesVideo,
  type Incoming,
  type Outgoing,
  type State,
  type Signal,
} from '../../shared/protocol'
export type Client = Socket<Outgoing, Incoming>
const stun = import.meta.env.VITE_STUN_URL || 'stun:stun.cloudflare.com:3478'

export function videoLink(socket: Client, display: (status: string, stream?: MediaStream) => void) {
  let peer: RTCPeerConnection | undefined, out: MediaStreamTrack | undefined
  let configured = Promise.resolve()
  let link = '',
    timer = 0,
    retries = 0
  let pending: RTCIceCandidateInit[] = []
  function close() {
    clearTimeout(timer)
    peer?.close()
    peer = undefined
    out?.stop()
    out = undefined
    link = ''
    pending = []
    display('Video off')
  }
  function failed(pc: RTCPeerConnection) {
    if (pc !== peer) return
    clearTimeout(timer)
    display('Video unavailable')
    if (retries++ < 2) timer = window.setTimeout(() => socket.emit('relink'), 2200)
  }
  async function receive(data: Signal) {
    const pc = peer
    if (!pc || data.link !== link) return
    try {
      if (data.description) {
        await configured
        if (peer !== pc) return
        await pc.setRemoteDescription(data.description)
        if (pc !== peer) return
        for (const c of pending.splice(0)) await pc.addIceCandidate(c)
        if (data.description.type === 'offer') {
          await pc.setLocalDescription(await pc.createAnswer())
          if (pc === peer) socket.emit('signal', { link, description: pc.localDescription!.toJSON() })
        }
      } else if (data.candidate) {
        if (pc.remoteDescription) await pc.addIceCandidate(data.candidate)
        else if (pending.length < 100) pending.push(data.candidate)
      }
    } catch {
      failed(pc)
    }
  }
  socket.on('signal', receive)
  function update(s: State, stream: MediaStream | undefined, seat: number) {
    if (!stream || s.players.length !== 2 || !s.players.every((p) => p.camera && p.connected))
      return close()
    const live = sharesVideo(s.phase)
    if (link === s.link && out) {
      out.enabled = live
      return
    }
    close()
    try {
      const pc = new RTCPeerConnection({ iceServers: [{ urls: stun }] })
      configured = new Promise<void>((resolve) => {
        socket.timeout(6000).emit('ice', (error, servers) => {
          try {
            if (!error && peer === pc && servers.length)
              pc.setConfiguration({ iceServers: [{ urls: stun }, ...servers] })
          } catch {
            /* Keep direct video available if relay configuration fails. */
          }
          resolve()
        })
      })
      peer = pc
      link = s.link
      // Never attach the inference track. Disabled video clones transmit black frames.
      out = stream.getVideoTracks()[0].clone()
      out.enabled = live
      pc.addTrack(out, new MediaStream([out]))
      display('Connecting video…')
      timer = window.setTimeout(() => failed(pc), 15000)
      let remote: MediaStream | undefined
      pc.ontrack = (e) => {
        if (peer === pc) {
          remote = new MediaStream([e.track])
          display('Video linked', remote)
        }
      }
      pc.onconnectionstatechange = () => {
        if (pc !== peer) return
        if (pc.connectionState === 'connected') {
          clearTimeout(timer)
          retries = 0
          display('Connected', remote)
        }
        if (pc.connectionState === 'failed') failed(pc)
        if (pc.connectionState === 'disconnected') {
          clearTimeout(timer)
          timer = window.setTimeout(() => failed(pc), 4000)
          display('Reconnecting…')
        }
      }
      pc.onicecandidate = (e) => {
        if (e.candidate && pc === peer) socket.emit('signal', { link, candidate: e.candidate.toJSON() })
      }
      if (!seat)
        void configured
          .then(() => pc.createOffer())
          .then(async (offer) => {
            await pc.setLocalDescription(offer)
            if (pc === peer) socket.emit('signal', { link, description: pc.localDescription!.toJSON() })
          })
          .catch(() => failed(pc))
    } catch {
      close()
      display('Video unavailable')
    }
  }
  return {
    update,
    close,
    destroy() {
      close()
      socket.off('signal', receive)
    },
  }
}
