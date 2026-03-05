const { Pool } = require('pg');
const { config } = require('./config');

const pool = new Pool({
  connectionString: config.postgres.connectionString
});

async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS events (
      id UUID PRIMARY KEY,
      user_id VARCHAR(100) NOT NULL,
      event_type VARCHAR(100) NOT NULL,
      source VARCHAR(100) NOT NULL,
      payload JSONB NOT NULL,
      received_at TIMESTAMP NOT NULL,
      processed_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_events_event_type ON events(event_type);
    CREATE INDEX IF NOT EXISTS idx_events_received_at ON events(received_at);
  `);
}

module.exports = { pool, ensureSchema };
