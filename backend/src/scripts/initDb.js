import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { closeDatabase, initDatabase, query } from '../db.js'
import { seedProducts } from '../seedProducts.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, '..', '..', '.pgdata')

async function main() {
  fs.mkdirSync(dataDir, { recursive: true })
  await initDatabase(dataDir)

  const schemaPath = path.join(__dirname, '..', 'schema.sql')
  const schema = fs.readFileSync(schemaPath, 'utf8')
  const statements = schema
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
  for (const stmt of statements) {
    await query(stmt)
  }

  for (const p of seedProducts) {
    await query(
      `INSERT INTO products (id, name, category, price, image, blurb, spice_levels, extras, popular, stock)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         category = EXCLUDED.category,
         price = EXCLUDED.price,
         image = EXCLUDED.image,
         blurb = EXCLUDED.blurb,
         spice_levels = EXCLUDED.spice_levels,
         extras = EXCLUDED.extras,
         popular = EXCLUDED.popular,
         stock = EXCLUDED.stock`,
      [
        p.id,
        p.name,
        p.category,
        p.price,
        p.image,
        p.blurb,
        JSON.stringify(p.spice_levels),
        JSON.stringify(p.extras),
        p.popular,
        p.stock,
      ],
    )
  }

  console.log('Database schema applied and products seeded.')
  await closeDatabase()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})