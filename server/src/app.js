const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const env = require('./config/env');
const routes = require('./routes');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

if (env.isProd) app.set('trust proxy', 1); // correct client IPs for rate limiting behind a proxy
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: env.clientUrl, credentials: true })); // only the configured frontend origin
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
if (!env.isProd && env.nodeEnv !== 'test') app.use(morgan('dev'));

app.use('/api/v1', apiLimiter, routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
