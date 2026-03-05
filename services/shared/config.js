function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === null || value === '') {
    throw new Error(`Missing required env variable: ${name}`);
  }
  return value;
}

const config = {
  kafka: {
    brokers: required('KAFKA_BROKERS', 'kafka:9092').split(','),
    topic: required('KAFKA_TOPIC', 'events.raw')
  },
  postgres: {
    connectionString: required(
      'DATABASE_URL',
      'postgresql://eventflow:eventflow@postgres:5432/eventflow'
    )
  },
  redis: {
    url: required('REDIS_URL', 'redis://redis:6379')
  },
  auth: {
    jwtSecret: required('JWT_SECRET', 'dev-secret-change-me')
  },
  grpc: {
    analyticsHost: required('GRPC_ANALYTICS_HOST', 'analytics-service:50051')
  }
};

module.exports = { config };
