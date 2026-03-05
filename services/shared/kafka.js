const { Kafka, logLevel } = require('kafkajs');
const { config } = require('./config');

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || 'eventflow-client',
  brokers: config.kafka.brokers,
  logLevel: logLevel.NOTHING
});

module.exports = { kafka };
