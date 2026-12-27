import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import { classify, type Reading } from './gesture'

export async function loadTracker() {
  const base = import.meta.env.BASE_URL
  return HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(base + 'vision-wasm'), {
    baseOptions: { modelAssetPath: base + 'models/hand-v1.task' },
    numHands: 2,
    runningMode: 'VIDEO',
    minHandDetectionConfidence: 0.65,
    minHandPresenceConfidence: 0.65,
    minTrackingConfidence: 0.6,
  })
}
export function track(
  model: HandLandmarker,
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  report: (reading: Reading, time: number) => void,
  fail: () => void,
) {
  let id = 0,
    lastMedia = -Infinity,
    interval = 30
  const frames = typeof video.requestVideoFrameCallback === 'function'
  function schedule() {
    id = frames ? video.requestVideoFrameCallback(frame) : requestAnimationFrame(frame)
  }
  function frame(_stamp: number, metadata?: VideoFrameCallbackMetadata) {
    const now = performance.now()
    // Media timestamps avoid dropping 30 Hz frames due to jitter in callback delivery.
    const media = (metadata?.mediaTime ?? video.currentTime) * 1000
    if (video.readyState >= 2 && media - lastMedia >= interval) {
      lastMedia = media
      try {
        const { landmarks } = model.detectForVideo(video, now)
        interval = Math.min(115, Math.max(30, (performance.now() - now) * 1.15))
        const ctx = canvas.getContext('2d')!
        const w = video.videoWidth,
          h = video.videoHeight
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w
          canvas.height = h
        }
        ctx.clearRect(0, 0, w, h)
        ctx.strokeStyle = '#00ffbb'
        ctx.lineWidth = 3
        for (const points of landmarks) {
          ctx.beginPath()
          for (const { start, end } of HandLandmarker.HAND_CONNECTIONS) {
            ctx.moveTo(points[start].x * w, points[start].y * h)
            ctx.lineTo(points[end].x * w, points[end].y * h)
          }
          ctx.stroke()
        }
        report(classify(landmarks, w / h), now)
      } catch {
        fail()
        return
      }
    }
    schedule()
  }
  schedule()
  return () => (frames ? video.cancelVideoFrameCallback(id) : cancelAnimationFrame(id))
}
