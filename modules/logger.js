import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOG_PATH = path.join(__dirname, '..', 'logs', 'requests.log');

export function logRequest(req, res) {
  const start = Date.now();

  res.on('finish', async () => {
    const duration = Date.now() - start;
    const timestamp = new Date().toISOString();
    const line = `[${timestamp}] ${req.method} ${req.url} ${res.statusCode} ${duration}ms`;

    console.log(line);

    try {
      await mkdir(path.dirname(LOG_PATH), { recursive: true });
      await appendFile(LOG_PATH, `${line}\n`, 'utf8');
    } catch (error) {
      console.error('Failed to write log file:', error.message);
    }
  });
}