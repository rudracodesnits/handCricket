import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Stability, type Reading } from './gesture'

export function useCamera(onFrame: (value: number | null, time: number) => void) {
  const video = useRef<HTMLVideoElement>(null),
    canvas = useRef<HTMLCanvasElement>(null)
  const [stream, setStream] = useState<MediaStream>()
  const [tracking, setTracking] = useState(false)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [device, setDevice] = useState('')
  const [attempt, restart] = useState(0)
  const [status, setStatus] = useState('Requesting camera access…')
  const [reading, setReading] = useState<Reading>({ value: null, hint: 'Starting…' })
  const report = useEffectEvent(onFrame)
  useEffect(() => {
    let closed = false,
      source: MediaStream | undefined,
      cleanup = () => {},
      watchdog = 0
    const player = video.current!,
      overlay = canvas.current!
    const smoother = new Stability()
    function stop() {
      closed = true
      cleanup()
      clearInterval(watchdog)
      source?.getTracks().forEach((t) => t.stop())
      player.srcObject = null
      overlay.getContext('2d')?.clearRect(0, 0, overlay.width, overlay.height)
    }
    function fail(message: string) {
      if (closed) return
      stop()
      setStatus(message)
      setTracking(false)
      setStream(undefined)
      setReading({ value: null, hint: 'Camera offline' })
    }
    async function start() {
      if (!window.isSecureContext) return fail('Open this page over HTTPS or localhost.')
      if (!navigator.mediaDevices?.getUserMedia) return fail('Use a browser with camera support.')
      try {
        source = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 30 },
            ...(device ? { deviceId: { exact: device } } : { facingMode: 'user' }),
          },
        })
        if (closed) {
          source.getTracks().forEach((t) => t.stop())
          return
        }
        const track = source.getVideoTracks()[0]
        track.onended = () => fail('Camera disconnected. Reconnect and retry.')
        player.srcObject = source
        await player.play()
        if (closed) return
        setStream(source)
        setStatus('Camera allowed · Loading hand model…')
        setDevices(
          (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'),
        )
      } catch (error) {
        return fail(
          error instanceof DOMException && error.name === 'NotAllowedError'
            ? 'Camera denied. Allow camera access in site settings and retry.'
            : 'Camera unavailable. Connect a camera or close other camera apps and retry.',
        )
      }
      try {
        const tracker = await import('./tracker')
        if (closed) return
        const model = await tracker.loadTracker()
        if (closed) {
          model.close()
          return
        }
        let last = performance.now(),
          previous = ''
        const cancel = tracker.track(
          model,
          player,
          overlay,
          (r, time) => {
            last = time
            const { stable } = smoother.sample('preview', r.value, time)
            const hint = stable === null && r.value !== null ? 'Hold steady' : r.hint
            if (previous !== hint + stable) {
              setReading({ value: stable, hint })
              previous = hint + stable
            }
            report(r.value, time)
          },
          () => fail('Tracking stopped. Retry the camera.'),
        )
        cleanup = () => {
          cancel()
          model.close()
        }
        watchdog = window.setInterval(() => {
          if (!document.hidden && performance.now() - last > 5000)
            fail('Video stalled. Retry the camera.')
        }, 1000)
        setTracking(true)
        setStatus('Camera active')
      } catch {
        fail('Hand model failed. Check your connection and retry.')
      }
    }
    void start()
    return stop
  }, [attempt, device])
  function retry(id = '') {
    setTracking(false)
    setStream(undefined)
    setReading({ value: null, hint: 'Starting…' })
    setStatus('Requesting camera access…')
    setDevice(id)
    restart((a) => a + 1)
  }
  return { video, canvas, devices, stream, tracking, status, reading, retry }
}
