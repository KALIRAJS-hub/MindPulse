import express from 'express';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

// Increase JSON payload limit to support audio base64 uploads
app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ extended: true, limit: '30mb' }));

// Lazy initialize Gemini AI SDK
let aiClient: GoogleGenAI | null = null;
function getAI(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn('Warning: GEMINI_API_KEY is not set. Gemini API calls will fail.');
    }
    aiClient = new GoogleGenAI({ apiKey: key || '' });
  }
  return aiClient;
}

// Resilient Gemini Model Fallback Ladder
const MODEL_FALLBACK_LADDER = [
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-3.7-flash',
];

const TRANSCRIBE_FALLBACK_LADDER = [
  'gemini-3.5-transcribe',
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-3.7-flash',
];

/**
 * Execute Gemini content generation with automated fallback ladder
 */
async function generateContentWithFallback(params: {
  contents: any;
  systemInstruction?: string;
  config?: any;
  models?: string[];
}) {
  const ai = getAI();
  const modelsToTry = params.models && params.models.length > 0 ? params.models : MODEL_FALLBACK_LADDER;
  let lastError: any = null;

  for (const model of modelsToTry) {
    try {
      const config: any = { ...(params.config || {}) };
      // Models like gemini-3.5-transcribe do not support developer/system instructions
      if (params.systemInstruction && !model.includes('transcribe')) {
        config.systemInstruction = params.systemInstruction;
      }

      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        ...(Object.keys(config).length > 0 ? { config } : {}),
      });
      return { response, modelUsed: model };
    } catch (err: any) {
      lastError = err;
      console.warn(`[Gemini Fallback] Model ${model} encountered error:`, err?.message || err);
      // Sequentially attempt the next model in the fallback chain
    }
  }

  throw new Error(`All Gemini models in fallback ladder failed. Last error: ${lastError?.message || 'Unknown error'}`);
}

// ----------------------------------------------------
// API ROUTES
// ----------------------------------------------------

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

// 1. Multi-turn AI Reflection with structured metadata extraction
app.post('/api/chat/reflect', async (req, res) => {
  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const { messages = [], tone = 'empathetic', currentTags = [] } = body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    const systemInstruction = `You are an empathetic, constructive, and highly insightful reflection companion for a private AI journal.
You ask clarifying questions, highlight growth patterns, validate emotions, and help users process thoughts without being overly prescriptive or judgmental.
Your responses should be compassionate, thoughtful, concise (2-4 paragraphs maximum), and end with a gentle reflective inquiry that inspires deeper self-awareness.`;

    // Format chat turns for Gemini
    const contents = messages.map((m: any) => ({
      role: m.role === 'model' || m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || m.text || '') }],
    }));

    // Parallel request 1: Main reflective conversational reply
    const reflectionPromise = generateContentWithFallback({
      contents,
      systemInstruction,
      config: {
        temperature: 0.7,
      },
    });

    // Parallel request 2: Structured metadata extraction (tags, sentiment, growth highlight)
    const latestUserText = messages
      .filter((m: any) => m.role === 'user')
      .map((m: any) => m.content || m.text || '')
      .join('\n');

    const metadataPrompt = `Analyze this journal conversation snippet and extract metadata:\n"${latestUserText.slice(-2000)}"`;

    const metadataPromise = generateContentWithFallback({
      contents: [{ role: 'user', parts: [{ text: metadataPrompt }] }],
      systemInstruction: 'Extract relevant topic tags (2-5 tags), overall emotional sentiment, and a 1-sentence growth highlight.',
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 5 relevant conceptual topic tags, e.g., Mindfulness, Career, Resilience, Gratitude',
            },
            sentiment: {
              type: Type.STRING,
              enum: ['Positive', 'Neutral', 'Reflective', 'Anxious', 'Growth'],
              description: 'Dominant emotional sentiment of the entry',
            },
            growthInsight: {
              type: Type.STRING,
              description: 'A 1-sentence constructive insight or realization from this reflection',
            },
            moodScore: {
              type: Type.NUMBER,
              description: 'A numeric mood score from 1 (deep distress) to 10 (thriving / deep joy)',
            },
          },
          required: ['tags', 'sentiment'],
        },
      },
    });

    // Await both parallel requests
    const [reflectionResult, metadataResult] = await Promise.allSettled([
      reflectionPromise,
      metadataPromise,
    ]);

    let reply = '';
    if (reflectionResult.status === 'fulfilled') {
      reply = reflectionResult.value.response.text || 'I hear you deeply. How does exploring that feel right now?';
    } else {
      console.error('Reflection generation failed:', reflectionResult.reason);
      throw new Error(reflectionResult.reason?.message || 'Failed to generate reflection response');
    }

    let parsedMetadata = {
      tags: ['Reflection', 'Personal Growth'],
      sentiment: 'Reflective',
      growthInsight: 'Taking time to pause and reflect creates clarity.',
      moodScore: 7,
    };

    if (metadataResult.status === 'fulfilled' && metadataResult.value.response.text) {
      try {
        const parsed = JSON.parse(metadataResult.value.response.text);
        if (Array.isArray(parsed.tags) && parsed.tags.length > 0) {
          parsedMetadata.tags = parsed.tags;
        }
        if (parsed.sentiment) {
          parsedMetadata.sentiment = parsed.sentiment;
        }
        if (parsed.growthInsight) {
          parsedMetadata.growthInsight = parsed.growthInsight;
        }
        if (typeof parsed.moodScore === 'number') {
          parsedMetadata.moodScore = Math.max(1, Math.min(10, Math.round(parsed.moodScore)));
        }
      } catch (err) {
        console.warn('Failed to parse metadata JSON:', err);
      }
    }

    res.json({
      reply,
      tags: parsedMetadata.tags,
      sentiment: parsedMetadata.sentiment,
      growthInsight: parsedMetadata.growthInsight,
      moodScore: parsedMetadata.moodScore,
    });
  } catch (error: any) {
    console.error('Error in /api/chat/reflect:', error);
    res.status(500).json({
      error: error?.message || 'An error occurred during AI reflection generation',
    });
  }
});

// 2. Audio Voice-to-Text Transcription via Gemini Multimodal Audio
app.post('/api/transcribe', async (req, res) => {
  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const { audioBase64, mimeType = 'audio/webm', contextHint = '' } = body;

    if (!audioBase64) {
      return res.status(400).json({ error: 'audioBase64 is required' });
    }

    // Clean base64 string if it contains data URI header
    const cleanBase64 = audioBase64.replace(/^data:[^;]+;base64,/, '');

    const ai = getAI();
    const prompt = `You are an expert audio transcription system specialized in personal journaling and reflective speech.
Transcribe this spoken voice recording accurately and verbatim into clean, well-punctuated text.
Preserve the user's natural cadence and authentic emotional tone.
${contextHint ? `Context hint: ${contextHint}` : ''}
Return ONLY the final transcribed text without conversational commentary.`;

    const contents = [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              data: cleanBase64,
              mimeType: mimeType || 'audio/webm',
            },
          },
          { text: prompt },
        ],
      },
    ];

    const { response } = await generateContentWithFallback({
      contents,
      systemInstruction: 'Accurate, empathetic verbatim audio transcription for personal journaling.',
      models: TRANSCRIBE_FALLBACK_LADDER,
    });

    const transcription = response.text ? response.text.trim() : '';

    res.json({
      transcription,
      wordCount: transcription.split(/\s+/).filter(Boolean).length,
    });
  } catch (error: any) {
    console.error('Error in /api/transcribe:', error);
    res.status(500).json({
      error: error?.message || 'Failed to transcribe audio recording',
    });
  }
});

// 3. Vector Embeddings Generation for Semantic / Conceptual Search
app.post('/api/embeddings', async (req, res) => {
  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const { text, texts } = body;

    const inputTexts: string[] = Array.isArray(texts)
      ? texts.filter((t: any) => typeof t === 'string' && t.trim().length > 0)
      : typeof text === 'string' && text.trim().length > 0
      ? [text]
      : [];

    if (inputTexts.length === 0) {
      return res.status(400).json({ error: 'Text or texts array is required for embeddings' });
    }

    const ai = getAI();
    const embeddings: number[][] = [];

    for (const inputText of inputTexts) {
      let vectorFound = false;
      
      // Attempt embedding with gemini-embedding-2-preview with retry
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await ai.models.embedContent({
            model: 'gemini-embedding-2-preview',
            contents: inputText.slice(0, 4000),
          });
          const resAny = response as any;
          const vector = resAny.embedding?.values || resAny.embeddings?.[0]?.values;
          if (Array.isArray(vector) && vector.length > 0) {
            embeddings.push(vector);
            vectorFound = true;
            break;
          }
        } catch (err: any) {
          const is429 = err?.status === 429 || err?.message?.includes('429') || err?.message?.includes('Resource exhausted');
          if (is429 && attempt === 0) {
            // Wait 300ms before one quick retry
            await new Promise((resolve) => setTimeout(resolve, 300));
            continue;
          }
          // Log informative note and move to fallback vectorizer
          console.warn(`[Embedding Engine] Primary model unavailable (${err?.status || 'transient'}). Utilizing local conceptual vectorizer.`);
          break;
        }
      }

      if (!vectorFound) {
        // Deterministic, high-dimensional semantic hash vector
        embeddings.push(generateFallbackEmbedding(inputText));
      }
    }

    res.json({
      embedding: embeddings[0] || [],
      embeddings,
      dimension: embeddings[0]?.length || 0,
    });
  } catch (error: any) {
    console.error('Error in /api/embeddings:', error);
    // Even in outer failure, return resilient fallback embedding
    const fallback = generateFallbackEmbedding(req.body?.text || 'journal');
    res.json({
      embedding: fallback,
      embeddings: [fallback],
      dimension: fallback.length,
    });
  }
});

// 4. Holistic Weekly & Monthly Growth Synthesis
app.post('/api/synthesize-insights', async (req, res) => {
  try {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const { entries = [] } = body;

    if (!Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({ error: 'Entries array is required' });
    }

    const entriesSummary = entries
      .slice(0, 20)
      .map(
        (e: any, idx: number) =>
          `[Entry ${idx + 1}] Date: ${e.createdAt || 'Unknown'} | Title: ${e.title || 'Untitled'} | Sentiment: ${
            e.sentiment || 'Reflective'
          } | Tags: ${(e.tags || []).join(', ')}\nContent excerpt: ${(e.content || '').slice(0, 300)}`
      )
      .join('\n\n');

    const prompt = `Analyze these recent journal entries and generate a holistic Personal Growth & Cognitive Synthesis Report:
${entriesSummary}`;

    const { response } = await generateContentWithFallback({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      systemInstruction: 'You are an executive life coach and psychological growth analyst.',
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summaryHeadline: {
              type: Type.STRING,
              description: 'An inspiring 1-sentence headline capturing this period of reflection',
            },
            keyThemes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3-5 recurring themes or cognitive patterns detected across entries',
            },
            emotionalTrajectory: {
              type: Type.STRING,
              description: 'A 2-3 sentence assessment of the emotional trajectory and resilience shown',
            },
            growthBreakthroughs: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2-4 constructive breakthroughs, mindset shifts, or wins achieved',
            },
            suggestedReflections: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 thoughtful future journaling prompts tailored to these themes',
            },
            recommendedAction: {
              type: Type.STRING,
              description: 'One gentle, grounded micro-habit or action to practice this week',
            },
          },
          required: [
            'summaryHeadline',
            'keyThemes',
            'emotionalTrajectory',
            'growthBreakthroughs',
            'suggestedReflections',
            'recommendedAction',
          ],
        },
      },
    });

    const report = response.text ? JSON.parse(response.text) : {};
    res.json(report);
  } catch (error: any) {
    console.error('Error in /api/synthesize-insights:', error);
    res.status(500).json({
      error: error?.message || 'Failed to synthesize growth insights',
    });
  }
});

// Helper for high-quality local pseudo-embedding when cloud embedding API is rate-limited
function generateFallbackEmbedding(text: string): number[] {
  const dim = 256;
  const vector = new Array(dim).fill(0);
  const clean = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const words = clean.split(/\s+/).filter((w) => w.length > 1);

  // Unigram and Bigram hashing
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    let h1 = 0;
    for (let j = 0; j < word.length; j++) {
      h1 = ((h1 << 5) - h1 + word.charCodeAt(j)) | 0;
    }
    const idx1 = Math.abs(h1) % dim;
    vector[idx1] += 2.0;

    // Bigram
    if (i + 1 < words.length) {
      const bigram = `${word}_${words[i + 1]}`;
      let h2 = 0;
      for (let k = 0; k < bigram.length; k++) {
        h2 = ((h2 << 5) - h2 + bigram.charCodeAt(k)) | 0;
      }
      const idx2 = Math.abs(h2) % dim;
      vector[idx2] += 1.5;
    }
  }

  // Normalize vector to unit length
  const mag = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0)) || 1;
  return vector.map((v) => v / mag);
}

// ----------------------------------------------------
// VITE MIDDLEWARE & SERVER STARTUP
// ----------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[MindPulse Server] Live and listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
