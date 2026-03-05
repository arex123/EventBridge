const express = require('express');
const pinoHttp = require('pino-http');
const { randomUUID } = require('crypto');
const { kafka } = require('../shared/kafka');
const { config } = require('../shared/config');
const { logger } = require('../shared/logger');
const metrics = require('../shared/metrics');

const PORT = process.env.PORT || 3001;
const app = express();

app.use(express.json());
app.use(pinoHttp({ logger }));

const producer = kafka.producer();

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'producer-service' });
});

app.get('/metrics', (_req, res) => {
  res.json(metrics.snapshot());
});

app.post('/events', async (req, res) => {
  const event = {
    id: randomUUID(),
    userId: req.headers['x-user-id'] || 'anonymous',
    eventType: req.body.eventType,
    source: req.body.source,
    payload: req.body.payload,
    receivedAt: new Date().toISOString()
  };

  await producer.send({
    topic: config.kafka.topic,
    messages: [{ key: event.eventType, value: JSON.stringify(event) }]
  });

  metrics.increment('produced');
  res.status(202).json({ status: 'accepted', eventId: event.id });
});

async function start() {
  await producer.connect();
  app.listen(PORT, () => logger.info({ port: PORT }, 'Producer service running'));
}

start().catch((err) => {
  logger.error({ err }, 'producer startup failed');
  process.exit(1);
});
