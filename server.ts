import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

type Lang = 'uz' | 'ru' | 'en';

interface IncomingMessage {
  role: 'user' | 'assistant';
  text: string;
}

const LANGUAGE_LABELS: Record<Lang, string> = {
  uz: "O'zbek (lotin)",
  ru: 'Русский',
  en: 'English',
};

function buildSystemInstruction(lang: Lang): string {
  return [
    `Assistant for "MedFlow Toshkent" (automated pharma warehouse & delivery app).`,
    `Answer ONLY in ${LANGUAGE_LABELS[lang]}.`,
    `Keep answers VERY SHORT and clear: max 2–4 brief sentences or up to 5 short "- " bullets. No headings (#).`,
    `Use ONLY the provided JSON data snapshot for numbers, batches, dates, contacts, trips, or costs. Never invent missing data; state clearly if unavailable.`,
    `Never give medical, treatment, diagnosis, or dosage advice — politely refer the user to a pharmacist or doctor.`,
  ].join('\n');
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeMessages(raw: unknown): IncomingMessage[] {
  if (!Array.isArray(raw)) return [];
  const out: IncomingMessage[] = [];
  for (const item of raw.slice(-6)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const role = rec.role === 'assistant' ? 'assistant' : rec.role === 'user' ? 'user' : null;
    const text = sanitizeText(rec.text, 1500);
    if (role && text) {
      out.push({ role, text });
    }
  }
  return out;
}

function sanitizeContext(raw: unknown): string {
  if (!raw || typeof raw !== 'object') return '{}';
  try {
    const serialized = JSON.stringify(raw);
    return serialized.length > 8000 ? serialized.slice(0, 8000) : serialized;
  } catch {
    return '{}';
  }
}

function getErrorStatus(err: unknown): number {
  if (err && typeof err === 'object') {
    const e = err as { status?: number; statusCode?: number; message?: string };
    if (typeof e.status === 'number' && e.status >= 400 && e.status < 600) return e.status;
    if (typeof e.statusCode === 'number' && e.statusCode >= 400 && e.statusCode < 600) {
      return e.statusCode;
    }
    const msg = String(e.message ?? '');
    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) return 429;
    if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) return 403;
    if (msg.includes('401') || msg.includes('API_KEY_INVALID')) return 400;
    if (msg.includes('404') || msg.includes('NOT_FOUND')) return 404;
  }
  return 500;
}

function mapErrorCode(status: number): string {
  if (status === 429) return 'rate_limit';
  if (status === 403 || status === 400) return 'api_key_error';
  if (status === 404) return 'model_not_found';
  return 'upstream_error';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '128kb' }));

  app.post('/api/assistant', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'missing_key',
        message: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const rawLang = body?.lang;
    const lang: Lang = rawLang === 'ru' || rawLang === 'en' ? rawLang : 'uz';
    const messages = sanitizeMessages(body?.messages);

    if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
      res.status(400).json({
        error: 'invalid_request',
        message: 'At least one user message is required.',
      });
      return;
    }

    const contextJson = sanitizeContext(body?.context);
    const historyLines = messages
      .slice(0, -1)
      .map((m) => `${m.role === 'user' ? 'U' : 'A'}: ${m.text}`)
      .join('\n');
    const latestQuestion = messages[messages.length - 1].text;

    const promptParts = [
      `DATA: ${contextJson}`,
      ...(historyLines ? [`HISTORY:\n${historyLines}`] : []),
      `Q: ${latestQuestion}`,
    ];

    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    let streamStarted = false;
    try {
      const stream = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: promptParts.join('\n'),
        system_instruction: buildSystemInstruction(lang),
        generation_config: { thinking_level: 'minimal' },
        stream: true,
        store: false,
      });

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();
      streamStarted = true;

      for await (const event of stream) {
        if (clientClosed) break;
        if (
          event.event_type === 'step.delta' &&
          event.delta.type === 'text' &&
          event.delta.text
        ) {
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
        }
      }

      if (!clientClosed && !res.writableEnded) {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
      }
    } catch (err) {
      const status = getErrorStatus(err);
      const errCode = mapErrorCode(status);
      console.error(
        '[assistant] Gemini API error:',
        status,
        err instanceof Error ? err.message : String(err),
      );

      if (!streamStarted && !res.headersSent) {
        res.status(status).json({
          error: errCode,
          message: 'Unable to get a response from the assistant right now.',
        });
      } else if (!clientClosed) {
        res.write(`data: ${JSON.stringify({ error: errCode })}\n\n`);
        res.end();
      }
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'not_found' });
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MedFlow server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
