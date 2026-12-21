import { createApiApp } from './app.mjs'
import { db, hasDatabase } from './db.mjs'

const port = Number(process.env.NASHIVAI_API_PORT || process.env.PORT || 5174)
const app = createApiApp({ mode: 'docker' })

if (hasDatabase) {
  await db.query('select 1 from nashivai.packages limit 1')
}

app.listen(port, process.env.NASHIVAI_BIND || '127.0.0.1', () =>
  console.log('Nashivai API & Studio · http://localhost:' + port),
)
