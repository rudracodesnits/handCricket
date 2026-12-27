import { gestures } from './gesture'

// Show one example for each score, with the thumb first in the mask.
export function Hand({ value }: { value: number }) {
  const [thumb, ...fingers] = gestures[value][0]
  return (
    <svg
      viewBox="0 0 76 80"
      width="46"
      height="48"
      aria-hidden="true"
      fill="currentColor"
      stroke="#091629"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <rect x="19" y="36" width="50" height="40" rx="15" />
      {fingers.map((extended, i) => {
        const top = extended === '1' ? [10, 3, 8, 20][i] : 32
        return <rect key={i} x={18 + i * 13} y={top} width="13" height={51 - top} rx="6" />
      })}
      {thumb === '1' ? (
        <path d="M29 74 Q17 72 4 44 Q1 35 10 36 L27 51" />
      ) : (
        <rect x="14" y="50" width="36" height="13" rx="6" transform="rotate(-14 14 50)" />
      )}
    </svg>
  )
}
