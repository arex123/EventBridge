const express = require('express');
const pinoHttp = require('pino-http');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { pool, ensureSchema } = require('../shared/db');
const { logger } = require('../shared/logger');

const HTTP_PORT = process.env.PORT || 3003;
const GRPC_PORT = process.env.GRPC_PORT || 50051;

const app = express();
app.use(pinoHttp({ logger }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'analytics-service' });
});

app.get('/analytics/summary', async (_req, res) => {
  const summary = await loadSummary();
  res.json(summary);
});

async function loadSummary() {
  const totalResult = await pool.query('SELECT COUNT(*)::int AS count FROM events');
  const typeResult = await pool.query(`
    SELECT event_type, COUNT(*)::int AS count
    FROM events
    GROUP BY event_type
    ORDER BY count DESC
  `);

  return {
    totalEvents: totalResult.rows[0].count,
    eventBreakdown: typeResult.rows.map((row) => ({
      eventType: row.event_type,
      count: row.count
    }))
  };
}

const proto = protoLoader.loadSync(`${__dirname}/../proto/analytics.proto`);
const analyticsPkg = grpc.loadPackageDefinition(proto).analytics;

const grpcServer = new grpc.Server();
grpcServer.addService(analyticsPkg.AnalyticsService.service, {
  GetEventSummary: async (_call, callback) => {
    try {
      const summary = await loadSummary();
      callback(null, summary);
    } catch (error) {
      callback(error);
    }
  }
});

async function start() {
  await ensureSchema();

  app.listen(HTTP_PORT, () => {
    logger.info({ port: HTTP_PORT }, 'Analytics HTTP API running');
  });

  grpcServer.bindAsync(
    `0.0.0.0:${GRPC_PORT}`,
    grpc.ServerCredentials.createInsecure(),
    (err) => {
      if (err) {
        logger.error({ err }, 'failed to bind gRPC server');
        process.exit(1);
      }
      grpcServer.start();
      logger.info({ port: GRPC_PORT }, 'Analytics gRPC server running');
    }
  );
}

start().catch((err) => {
  logger.error({ err }, 'analytics startup failed');
  process.exit(1);
});
