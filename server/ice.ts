const key = process.env.TURN_KEY_ID
const secret = process.env.TURN_KEY_API_TOKEN
if (Boolean(key) !== Boolean(secret) || (key && !/^[a-zA-Z0-9_-]+$/.test(key)))
  throw Error('Configure both TURN_KEY_ID and TURN_KEY_API_TOKEN or leave both unset')
export async function relay(): Promise<RTCIceServer[]> {
  if (!key || !secret) return []
  const response = await fetch(
    'https://rtc.live.cloudflare.com/v1/turn/keys/' + key + '/credentials/generate-ice-servers',
    {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl: 1800 }),
      signal: AbortSignal.timeout(5000),
      redirect: 'error',
    },
  )
  if (!response.ok) return []
  const { iceServers } = (await response.json()) as { iceServers: RTCIceServer[] }
  return iceServers.filter(
    (s) =>
      s.username && s.credential && Array.isArray(s.urls) && s.urls.every((u) => /^turns?:/.test(u)),
  )
}
