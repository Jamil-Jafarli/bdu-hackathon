import 'dotenv/config';
import { createServer } from 'node:http';
import path from 'node:path';
import { aiConfigFromEnv } from './aiProvider';
import { createRequestHandler } from './app';
import { BduDatabase } from './database';
import { ValidationService } from './validationService';

const database = new BduDatabase(process.env.DATABASE_PATH || path.resolve('data/bdu.sqlite'));
const aiConfig = aiConfigFromEnv();
const validation = new ValidationService(database, aiConfig);
const handler = createRequestHandler({
  database,
  validation,
  aiConfig,
  staticDir: process.env.API_ONLY === 'true' ? undefined : path.resolve('dist'),
});
const server = createServer(handler);
const port = Number(process.env.PORT || 3001);
server.listen(port, '0.0.0.0', () => {
  console.log(`BDU API listening on http://0.0.0.0:${port}`);
});
const shutdown = () => {
  server.close(() => {
    database.close();
    process.exit(0);
  });
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
