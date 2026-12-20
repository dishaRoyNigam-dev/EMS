import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import mongoSanitize from 'mongo-sanitize';
import env from './config/env.js';
import routes from './routes/index.js';
import originCheck from './middlewares/originCheck.js';
import { notFound, errorHandler } from './middlewares/errorHandler.js';

const app = express();

app.disable('x-powered-by');
if (env.TRUST_PROXY !== false) app.set('trust proxy', env.TRUST_PROXY);

// Security headers
app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) => {
      // no Origin = curl / server-to-server / same-origin → allowed (they still need a token)
      if (!origin || env.CLIENT_URLS.includes(origin.replace(/\/$/, ''))) return cb(null, true);
      cb(null, false);
    },
    credentials: true,
  })
);

if (env.NODE_ENV !== 'test') app.use(morgan(env.IS_PROD ? 'combined' : 'dev'));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// NoSQL-injection hardening (strip keys starting with "$")
app.use((req, res, next) => {
  if (req.body) req.body = mongoSanitize(req.body);
  const q = mongoSanitize({ ...req.query });
  Object.defineProperty(req, 'query', { value: q, writable: true, configurable: true, enumerable: true });
  next();
});

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test',
    message: { success: false, message: 'Too many requests. Please try again later.' },
  })
);

app.use(originCheck);
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
