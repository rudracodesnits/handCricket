const domain = process.env.METERED_DOMAIN
const meteredSecret = process.env.METERED_SECRET_KEY
const validHost = /^[a-z0-9][a-z0-9_-]*\.metered\.live$/
if (Boolean(domain) !== Boolean(meteredSecret) ||
    (domain && !validHost.test(domain)))
  throw Error('Set METERED_DOMAIN to your app.metered.live hostname and provide METERED_SECRET_KEY')

export async function meteredRelay(host: string, token: string): Promise<RTCIceServer[]> {
  if (!validHost.test(host)) return []
  const endpoint = new URL('https://' + host + '/api/v1/turn/credential')
  endpoint.searchParams.set('secretKey', token)
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ label: 'hand-cricket', expiryInSeconds: 1800 }),
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) return []
  const { username, password } = await response.json()
  if (!username || !password || typeof username !== 'string' || typeof password !== 'string') return []
  return [{
    urls: [
      'turn:global.relay.metered.ca:80',
      'turn:global.relay.metered.ca:80?transport=tcp',
      'turn:global.relay.metered.ca:443',
      'turns:global.relay.metered.ca:443?transport=tcp',
    ],
    username,
    credential: password,
  }]
}

const key = process.env.TURN_KEY_ID
const secret = process.env.TURN_KEY_API_TOKEN
if (Boolean(key) !== Boolean(secret) || (key && !/^[a-zA-Z0-9_-]+$/.test(key)))
  throw Error('Configure both TURN_KEY_ID and TURN_KEY_API_TOKEN or leave both unset')
export async function relay(): Promise<RTCIceServer[]> {
  if (domain && meteredSecret) return meteredRelay(domain, meteredSecret)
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
