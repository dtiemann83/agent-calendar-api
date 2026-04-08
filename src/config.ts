import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const PORT = parseInt(process.env.PORT ?? '3000', 10);
export const DATA_DIR = path.resolve(
  __dirname,
  '..',
  process.env.DATA_DIR ?? 'data'
);
export const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORT}`;
