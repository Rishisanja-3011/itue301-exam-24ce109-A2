const { performance } = require('node:perf_hooks');

module.exports = function requestLogger(req, res, next) {
  const start = performance.now();
  res.on('finish', () => {
    console.log(`[${req.method}] [${req.originalUrl.split('?')[0]}] [${res.statusCode}] [${(performance.now() - start).toFixed(2)} ms]`);
  });
  next();
};
