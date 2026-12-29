import { Hand } from './Hand'
import { useState } from 'react'
import { gestures } from './gesture'
import type { useCamera } from './useCamera'
type Camera = ReturnType<typeof useCamera>
export function Preview({ camera }: { camera: Camera }) {
  const { reading, stream, devices, retry, video, canvas, status } = camera
  const [overlay, toggle] = useState(true)
  return (
    <>
      <div className="feed local">
        <video ref={video} autoPlay playsInline muted />
        <canvas hidden={!overlay} ref={canvas} />
        <i />
        <strong>{reading.value === 0 ? '✊' : (reading.value ?? '–')}</strong>
      </div>
      <p className={reading.value !== null ? 'good' : ''} aria-live="polite">
        {reading.value !== null && (
          <strong className="gesture-number">{reading.value === 0 ? 'Fist' : 'Number ' + reading.value}</strong>
        )}
        {reading.hint}
      </p>
      <small>{status}</small>
      <div className="controls">
        {devices.length > 1 && (
          <select
            aria-label="Camera"
            value={stream?.getVideoTracks()[0].getSettings().deviceId ?? ''}
            onChange={(e) => retry(e.target.value)}
          >
            {devices.map((d, i) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label || 'Camera ' + (i + 1)}
              </option>
            ))}
          </select>
        )}
        <label>
          <input type="checkbox" checked={overlay} onChange={() => toggle(!overlay)} /> Skeleton
        </label>
        <button className="minor" onClick={() => retry()}>
          Retry camera
        </button>
      </div>
    </>
  )
}
export function Guide({ value }: { value: number | null }) {
  return (
    <section className="guide glass-card">
      <h3>Gesture guide</h3>
      <p>
        Face the light. Keep one whole hand in frame. Start with a fist, then hold your number steady.
        The thumb counts with other fingers. On its own, it means 6.
      </p>
      <div>
        {gestures.map(([, label], i) => (
          <span key={i} className={value === i ? 'active' : ''}>
            <Hand value={i} />
            <b>{i || 'Fist'}</b>
            {label}
          </span>
        ))}
      </div>
    </section>
  )
}
