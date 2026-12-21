import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { REPO_ROOT, archive, db, hasDatabase } from './db.mjs'

if (!hasDatabase) {
  console.error('No PostgreSQL connection configured. Set DATABASE_URL or run `node server/init.mjs` first.')
  process.exit(1)
}

const client = await db.connect()
try {
  await client.query('begin')
  await client.query('select pg_advisory_xact_lock(23572671)')
  await client.query(
    'create schema if not exists nashivai; create table if not exists nashivai.schema_history(filename text primary key)',
  )
  const migrationsDir = resolve(REPO_ROOT, 'database/migrations')
  for (const file of readdirSync(migrationsDir)
    .filter((x) => x.endsWith('.sql'))
    .sort()) {
    const done = await client.query('select 1 from nashivai.schema_history where filename=$1', [file])
    if (done.rowCount) continue
    await client.query(readFileSync(resolve(migrationsDir, file), 'utf8'))
    await client.query('insert into nashivai.schema_history values ($1)', [file])
  }
  const guides = JSON.parse(readFileSync(resolve(REPO_ROOT, 'database/destinations.json'), 'utf8'))
  for (const { id, ...content } of guides) {
    await client.query('insert into nashivai.guides(id,content) values ($1,$2) on conflict do nothing', [id, content])
    if (Number.isFinite(content.lat) && Number.isFinite(content.lng)) {
      await client.query(
        `update nashivai.guides set content = content || jsonb_build_object('lat',$2::float8,'lng',$3::float8)
         where id=$1 and not (content ? 'lat')`,
        [id, content.lat, content.lng],
      )
    }
  }
  const existing = new Set()
  if (process.argv.includes('--missing-only')) {
    const { rows } = await client.query('select code from nashivai.packages')
    for (const row of rows) existing.add(row.code)
  }
  for (const { id, title, type, days, route, ...details } of Object.values(archive.trips)) {
    if (existing.has(id)) continue
    await client.query(
      `insert into nashivai.packages(code,title,category,days,details) values ($1,$2,$3,$4,$5)
       on conflict (code) do update set
         title = excluded.title,
         category = excluded.category,
         days = excluded.days,
         details = excluded.details`,
      [id, title, type, days, details],
    )
    await client.query('delete from nashivai.itinerary where package_code=$1', [id])
    for (const [index, [heading, lines]] of route.entries()) {
      await client.query('insert into nashivai.itinerary values ($1,$2,$3,$4)', [
        id,
        index + 1,
        heading,
        JSON.stringify(lines),
      ])
    }
  }
  await client.query('commit')
  console.log('Nashivai database schema ready and synced.')
} catch (error) {
  await client.query('rollback')
  throw error
} finally {
  client.release()
  await db.end()
}
