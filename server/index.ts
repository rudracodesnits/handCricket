import { createServer } from './rooms.ts'
const port = Number(process.env.PORT || 3001)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT')
const server = createServer(port, '0.0.0.0')
let stopping = false
function shutdown() {
  if (stopping) return
  stopping = true
  const deadline = setTimeout(() => process.exit(1), 10000)
  deadline.unref()
  void server.stop().then(() => clearTimeout(deadline))
}
process.once('SIGTERM', shutdown)
process.once('SIGINT', shutdown)
