import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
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
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/monarch/learn-more', async (req: Request, res: Response) => {
    try {
      const monarchName =
        typeof req.body?.monarchName === 'string' ? req.body.monarchName.trim() : '';
      const targetLanguage =
        typeof req.body?.targetLanguage === 'string' && req.body.targetLanguage.trim()
          ? req.body.targetLanguage.trim()
          : 'English';

      if (!monarchName) {
        res.status(400).json({ error: 'monarchName is required.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = `Search the internet for information about the British monarch ${monarchName}.
Write a brief history about them in an engaging and accessible tone. Focus on their rise to power, key events during their reign, and their legacy. Keep it concise, around 3-4 paragraphs.

CRITICAL INSTRUCTION: You must translate the information you find on the internet on the fly and write your ENTIRE final response in ${targetLanguage}.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const groundingChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const rawSources: Array<{ uri: string; title: string }> = [];
      for (const chunk of groundingChunks) {
        const web = chunk?.web;
        if (web?.uri && web?.title) {
          rawSources.push({ uri: web.uri, title: web.title });
        }
      }
      const uniqueSources = Array.from(
        new Map(rawSources.map((item) => [item.uri, item])).values()
      );

      res.json({
        text: response.text ?? '',
        sources: uniqueSources,
      });
    } catch (error: unknown) {
      console.error('Error in /api/monarch/learn-more:', error);
      const status =
        typeof error === 'object' && error !== null && 'status' in error && typeof (error as { status: unknown }).status === 'number'
          ? (error as { status: number }).status
          : 500;
      const message =
        error instanceof Error ? error.message : 'Failed to fetch monarch history.';
      res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
    }
  });

  app.post('/api/monarch/translate', async (req: Request, res: Response) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const targetLanguage =
        typeof req.body?.targetLanguage === 'string' && req.body.targetLanguage.trim()
          ? req.body.targetLanguage.trim()
          : 'English';

      if (!text) {
        res.status(400).json({ error: 'text is required.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = `Translate the following text into ${targetLanguage}. Maintain the original formatting and tone.\n\n${text}`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
      });

      res.json({ text: response.text ?? '' });
    } catch (error: unknown) {
      console.error('Error in /api/monarch/translate:', error);
      const status =
        typeof error === 'object' && error !== null && 'status' in error && typeof (error as { status: unknown }).status === 'number'
          ? (error as { status: number }).status
          : 500;
      const message =
        error instanceof Error ? error.message : 'Failed to translate content.';
      res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
