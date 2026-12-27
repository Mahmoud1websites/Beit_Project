import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env, isProduction } from './config/env.js';
import routes from './routes/index.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';
import mcpRoutes from './routes/mcp.routes.js';

const app = express();

// Behind Render's proxy, read the real client IP (needed for rate limiting)
if (isProduction) {
  app.set('trust proxy', 1);
}

const allowedOrigins = new Set([
  env.CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:5174',
]);

// Allow frontend origins to load uploaded lease PDFs directly.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'frame-ancestors': ["'self'", ...allowedOrigins],
      },
    },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    xFrameOptions: false,
  })
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

if (env.MCP_ENABLED) {
  app.use('/mcp', mcpRoutes);
}

app.use(express.json()); // read JSON sent by the frontend
app.use(cookieParser()); // read cookies (needed for login later)
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

if (!isProduction) {
  app.use(morgan('dev')); // print every request in the terminal
}

app.use('/api', routes); // all routes start with /api
app.use(notFound);
app.use(errorHandler);

export default app;
