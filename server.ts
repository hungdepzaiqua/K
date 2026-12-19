import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getOptionalGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'word-craft-dreamcore' });
  });

  // Non-blocking Gemini physical trait inference for custom player-typed words
  app.post('/api/word/infer', async (req, res) => {
    try {
      const rawWord = typeof req.body?.word === 'string' ? req.body.word.trim().slice(0, 24) : '';
      if (!rawWord) {
        res.status(400).json({ error: 'Từ ngữ không hợp lệ.' });
        return;
      }

      const ai = getOptionalGeminiClient();
      if (!ai) {
        res.json({ configured: false, inferred: null });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Suy luận thuộc tính vật lý trong game 2D platformer cho từ tiếng Việt hoặc tiếng Anh: "${rawWord}".`,
        config: {
          systemInstruction:
            'Bạn là bộ máy vật lý game 2D. Trả về JSON mô tả vật thể đại diện cho từ ngữ: material (iron|wood|spring|fire|stone|ether), shape (anvil|bridge|spring|flame|block), mass (0.5 đến 7.0), bounciness (0.0 đến 1.6), flammable (boolean), heatSource (boolean), deformsSoil (boolean - true nếu vật rất nặng làm lún đất), traitLabel (tiếng Việt ngắn gọn <= 38 ký tự).',
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              material: {
                type: Type.STRING,
                enum: ['iron', 'wood', 'spring', 'fire', 'stone', 'ether'],
              },
              shape: {
                type: Type.STRING,
                enum: ['anvil', 'bridge', 'spring', 'flame', 'block'],
              },
              mass: { type: Type.NUMBER },
              bounciness: { type: Type.NUMBER },
              flammable: { type: Type.BOOLEAN },
              heatSource: { type: Type.BOOLEAN },
              deformsSoil: { type: Type.BOOLEAN },
              traitLabel: { type: Type.STRING },
            },
            required: [
              'material',
              'shape',
              'mass',
              'bounciness',
              'flammable',
              'heatSource',
              'deformsSoil',
              'traitLabel',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = rawText ? JSON.parse(rawText) : null;
      res.json({ configured: true, inferred: parsed });
    } catch {
      // Never block gameplay if Gemini fails or times out
      res.json({ configured: false, inferred: null });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const hasBuiltDist = fs.existsSync(path.join(distDir, 'index.html'));
  const isDevCommand =
    process.env.NODE_ENV === 'development' || process.env.npm_lifecycle_event === 'dev';
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (!isDevCommand && hasBuiltDist) ||
    (process.env.npm_lifecycle_event === 'start' && hasBuiltDist);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        allowedHosts: true,
        ws: {
          server,
          path: '/__vite_ws',
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
