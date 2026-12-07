import express from 'express';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT) || 3001;
const dataPath = fileURLToPath(new URL('../data/service-usage.json', import.meta.url));

app.get('/api/usage', async (_req, res) => {
  try {
    const contents = await readFile(dataPath, 'utf8');
    const records = JSON.parse(contents);
    if (!Array.isArray(records)) throw new TypeError('Expected the usage data to be a JSON array.');
    res.json(records);
  } catch (error) {
    console.error('Unable to read usage data:', error.message);
    res.status(500).json({ error: 'Usage data is unavailable. Check the data file and try again.' });
  }
});

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.listen(port, () => console.log(`Usage API listening on http://localhost:${port}`));

