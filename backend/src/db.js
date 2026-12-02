import { PGlite } from '@electric-sql/pglite'

let db = null

/** Open PostgreSQL-compatible database files under `dataDir`. */
export async function initDatabase(dataDir) {
  db = new PGlite(dataDir)
  return db
}

export async function closeDatabase() {
  if (db) {
    await db.close()
    db = null
  }
}

function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Start the API with npm run dev.')
  }
  return db
}

export async function query(text, params) {
  return getDb().query(text, params)
}

export async function withTransaction(run) {
  return getDb().transaction(async (tx) => {
    const client = {
      query: (text, params) => tx.query(text, params),
    }
    return run(client)
  })
}

export const pool = {
  end: () => closeDatabase(),
}