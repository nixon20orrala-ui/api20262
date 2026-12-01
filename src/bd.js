import { createPool } from "mysql2/promise";
import {
  BD_HOST,
  BD_DATABASE,
  BD_USER,
  BD_PASSWORD,
  BD_PORT
} from './config.js';

const usarSSL =
  process.env.BD_SSL === 'true' ||
  (BD_HOST && BD_HOST.includes('tidbcloud.com'));

export const conmysql = createPool({
  host: BD_HOST,
  user: BD_USER,
  password: BD_PASSWORD,
  database: BD_DATABASE,
  port: BD_PORT,
  ssl: usarSSL
    ? { rejectUnauthorized: true, minVersion: 'TLSv1.2' }
    : undefined
});