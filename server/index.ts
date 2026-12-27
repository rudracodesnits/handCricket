import { createServer } from './rooms.ts'
const port = Number(process.env.PORT || 3001)
createServer(port)
console.log('Hand Cricket listening on port', port)
