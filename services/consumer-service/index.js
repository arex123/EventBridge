const { kafka } = require('../shared/kafka');
const { config } = require('../shared/config');
const { logger } = require('../shared/logger');
const { pool, ensureSchema } = require('../shared/db');
const metrics = require('../shared/metrics');

const consumer = kafka.consumer({ groupId: process.env.KAFKA_GROUP_ID || 'eventflow-consumers' });

async function processEvent(event) {
  const query = `
    INSERT INTO events (id, user_id, event_type, source, payload, received_at, processed_at)
    VALUES ($1, $2, $3, $4, $5::jsonb, $6, NOW())
    ON CONFLICT (id) DO NOTHING;
  `;

  await pool.query(query, [
    event.id,
    event.userId,
    event.eventType,
    event.source,
    JSON.stringify(event.payload),
    event.receivedAt
  ]);
}

async function start() {
  await ensureSchema();
  await consumer.connect();
  await consumer.subscribe({ topic: config.kafka.topic, fromBeginning: true });

  logger.info('Consumer service subscribed to Kafka topic');

  await consumer.run({
    eachMessage: async ({ message }) => {
      try {
        const event = JSON.parse(message.value.toString());
        await processEvent(event);
        metrics.increment('consumed');
        logger.info({ eventId: event.id, eventType: event.eventType }, 'event processed');
      } catch (err) {
        metrics.increment('failed');
        logger.error({ err }, 'failed to process event');
      }
    }
  });
}

start().catch((err) => {
  logger.error({ err }, 'consumer startup failed');
  process.exit(1);
});
