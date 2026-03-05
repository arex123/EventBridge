const express = require('express');
const jwt = require('jsonwebtoken');
const Redis = require('ioredis');
const pinoHttp = require('pino-http');
const { z } = require('zod');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { config } = require('../shared/config');
const { logger } = require('../shared/logger');

const PORT = process.env.PORT || 3000;
const PRODUCER_URL = process.env.PRODUCER_URL || 'http://producer-service:3001';

const app = express();
const redis = new Redis(config.redis.url);
app.use(express.json());
app.use(pinoHttp({ logger }));

const requestSchema = z.object({
  eventType: z.string().min(1),
  source: z.string().min(1),
  payload: z.record(z.any())
});

const analyticsProto = protoLoader.loadSync(`${__dirname}/../proto/analytics.proto`);
const analyticsPkg = grpc.loadPackageDefinition(analyticsProto).analytics;
const analyticsClient = new analyticsPkg.AnalyticsService(
  config.grpc.analyticsHost,
  grpc.credentials.createInsecure()
);

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing Bearer token' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, config.auth.jwtSecret);
    req.user = payload;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

async function rateLimiter(req, res, next) {
  const key = `rate:${req.user.sub || 'anonymous'}`;
  const current = await redis.incr(key);
  if (current === 1) {
    await redis.expire(key, 60);
  }

  if (current > 100) {
    return res.status(429).json({ error: 'Rate limit exceeded. Try again in 1 minute.' });
  }

  return next();
}

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'api-gateway' });
});

app.post('/auth/token', (req, res) => {
  const userId = req.body?.userId || 'demo-user';
  const token = jwt.sign({ sub: userId, role: 'user' }, config.auth.jwtSecret, {
    expiresIn: '1h'
  });
  res.json({ token });
});

app.post('/events', authenticate, rateLimiter, async (req, res) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid payload', details: parsed.error.flatten() });
  }

  const response = await fetch(`${PRODUCER_URL}/events`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': req.user.sub
    },
    body: JSON.stringify(parsed.data)
  });

  const payload = await response.json();
  return res.status(response.status).json(payload);
});

app.get('/analytics/summary', authenticate, (req, res) => {
  analyticsClient.GetEventSummary({}, (err, result) => {
    if (err) {
      req.log.error({ err }, 'analytics call failed');
      return res.status(500).json({ error: 'Analytics service unavailable' });
    }
    return res.json(result);
  });
});

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'API Gateway running');
});
