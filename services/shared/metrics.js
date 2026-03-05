const metricsState = {
  produced: 0,
  consumed: 0,
  failed: 0
};

function increment(metric) {
  if (Object.hasOwn(metricsState, metric)) {
    metricsState[metric] += 1;
  }
}

function snapshot() {
  return { ...metricsState, timestamp: new Date().toISOString() };
}

module.exports = { increment, snapshot };
