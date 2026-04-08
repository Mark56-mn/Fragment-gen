import express from 'express';
import { createServer as createViteServer } from 'vite';
import OpenAI from 'openai';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import cors from 'cors';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // --- 1. SCRIPT GENERATION (NVIDIA) ---
  app.post('/api/improve-script', async (req, res) => {
    try {
      const { script, style } = req.body;
      
      const apiKey = process.env.NVIDIA_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: 'NVIDIA_API_KEY environment variable is not set.' });
      }

      const client = new OpenAI({
        baseURL: 'https://integrate.api.nvidia.com/v1',
        apiKey: apiKey,
      });

      const prompt = `You are an expert film director and screenwriter. 
The user wants to create a video in the following style: ${style}.
Here is their initial script or idea:
"${script}"

Please improve this script, make it highly engaging, and break it down into a scene-by-scene storyboard. 
For each scene, provide:
1. Scene Number
2. Visual Description (detailed prompt for a video generation AI)
3. Narration/Dialogue (for text-to-speech AI)

Format the output clearly using Markdown.`;

      const completion = await client.chat.completions.create({
        model: "z-ai/glm4.7",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        max_tokens: 4000,
      });

      res.json({ result: completion.choices[0].message.content });
    } catch (error: any) {
      console.error('Error calling NVIDIA API:', error);
      let errorMessage = error.message || 'An error occurred while processing the script.';
      if (error.status === 403 || errorMessage.includes('403')) {
        errorMessage = 'Permission Denied (403): Your NVIDIA API key is invalid, expired, or does not have access to this model.';
      }
      res.status(error.status || 500).json({ error: errorMessage });
    }
  });

  // --- HELPER: HUGGING FACE API ---
  async function queryHuggingFace(model: string, data: any, apiKey: string, isJsonExpected = false) {
    let retries = 3;
    while (retries > 0) {
      const response = await fetch(`https://router.huggingface.co/hf-inference/models/${model}`, {
        headers: { 
          Authorization: `Bearer ${apiKey}`, 
          "Content-Type": "application/json" 
        },
        method: "POST",
        body: JSON.stringify(data),
      });

      const contentType = response.headers.get('content-type');

      if (!response.ok) {
        if (response.status === 503) {
          const result = await response.json();
          const waitTime = result.estimated_time || 10;
          console.log(`Model ${model} is loading, waiting ${waitTime} seconds...`);
          await new Promise(resolve => setTimeout(resolve, waitTime * 1000));
          retries--;
          continue;
        }
        let errorText = await response.text();
        try {
          const json = JSON.parse(errorText);
          errorText = json.error || errorText;
        } catch (e) {}
        throw new Error(`Hugging Face API Error (${response.status}): ${errorText}`);
      }

      if (!isJsonExpected && contentType && contentType.includes('application/json')) {
         const result = await response.json();
         if (result.error) throw new Error(`Hugging Face Error: ${result.error}`);
         throw new Error(`Unexpected JSON response instead of media: ${JSON.stringify(result)}`);
      }

      return isJsonExpected ? response.json() : response;
    }
    throw new Error(`Model ${model} failed to load after multiple attempts.`);
  }

  // --- 2. ASSET GENERATION ---
  app.post('/api/generate-image', async (req, res) => {
    try {
      const { prompt, model, hfKey } = req.body;
      const apiKey = hfKey || process.env.HUGGINGFACE_API_KEY;
      if (!apiKey) throw new Error("Hugging Face API Key is missing. Please add it in Settings.");

      const response = await queryHuggingFace(model || "black-forest-labs/FLUX.1-schnell", { inputs: prompt }, apiKey);
      const buffer = Buffer.from(await response.arrayBuffer());
      const base64 = `data:image/jpeg;base64,${buffer.toString('base64')}`;
      
      res.json({ result: base64 });
    } catch (error: any) {
      console.error('Image Generation Error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/generate-video', async (req, res) => {
    try {
      const { prompt, model, hfKey } = req.body;
      const apiKey = hfKey || process.env.HUGGINGFACE_API_KEY;
      if (!apiKey) throw new Error("Hugging Face API Key is missing. Please add it in Settings.");

      const response = await queryHuggingFace(model || "cerspense/zeroscope_v2_576w", { inputs: prompt }, apiKey);
      const buffer = Buffer.from(await response.arrayBuffer());
      const base64 = `data:video/mp4;base64,${buffer.toString('base64')}`;
      
      res.json({ result: base64 });
    } catch (error: any) {
      console.error('Video Generation Error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/generate-audio', async (req, res) => {
    try {
      const { prompt, model, hfKey, elevenLabsKey } = req.body;
      
      if (model === 'elevenlabs') {
        const apiKey = elevenLabsKey || process.env.ELEVENLABS_API_KEY;
        if (!apiKey) throw new Error("ElevenLabs API Key is missing. Please add it in Settings.");
        
        // Using a default voice ID (Rachel)
        const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM`, {
          method: 'POST',
          headers: {
            'xi-api-key': apiKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ text: prompt, model_id: "eleven_multilingual_v2" })
        });
        
        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`ElevenLabs Error: ${errText}`);
        }
        
        const buffer = Buffer.from(await response.arrayBuffer());
        const base64 = `data:audio/mpeg;base64,${buffer.toString('base64')}`;
        res.json({ result: base64 });
        
      } else {
        // Hugging Face Audio
        const apiKey = hfKey || process.env.HUGGINGFACE_API_KEY;
        if (!apiKey) throw new Error("Hugging Face API Key is missing. Please add it in Settings.");

        const response = await queryHuggingFace(model || "espnet/kan-bayashi_ljspeech_vits", { inputs: prompt }, apiKey);
        const buffer = Buffer.from(await response.arrayBuffer());
        const base64 = `data:audio/flac;base64,${buffer.toString('base64')}`;
        res.json({ result: base64 });
      }
    } catch (error: any) {
      console.error('Audio Generation Error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // --- 3. CHAT ROOM ---
  app.post('/api/chat', async (req, res) => {
    try {
      const { messages, provider, model, hfKey, poeKey } = req.body;
      const lastMessage = messages[messages.length - 1].content;

      if (provider === 'gemini') {
        const apiKey = process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY;
        if (!apiKey) throw new Error("Gemini API Key is missing. Please check your Secrets panel.");
        const ai = new GoogleGenAI({ apiKey: apiKey });
        const prompt = messages.map((m: any) => `${m.role}: ${m.content}`).join('\n');
        const response = await ai.models.generateContent({
          model: model || 'gemini-2.5-flash',
          contents: prompt
        });
        res.json({ result: response.text });

      } else if (provider === 'huggingface') {
        const apiKey = hfKey || process.env.HUGGINGFACE_API_KEY;
        if (!apiKey) throw new Error("Hugging Face API Key is missing.");
        
        const response = await queryHuggingFace(model || "HuggingFaceH4/zephyr-7b-beta", { inputs: lastMessage }, apiKey, true);
        res.json({ result: response[0]?.generated_text || "No response generated." });

      } else if (provider === 'poe') {
        const apiKey = poeKey || process.env.POE_API_KEY;
        if (!apiKey) throw new Error("Poe API Key is missing. Please add it in Settings.");
        
        // Poe provides an OpenAI-compatible API
        const poeClient = new OpenAI({
          baseURL: 'https://api.poe.com/v1',
          apiKey: apiKey,
        });
        
        const completion = await poeClient.chat.completions.create({
          model: model || "Claude-3-Haiku", // Example Poe bot name
          messages: messages,
        });
        
        res.json({ result: completion.choices[0].message.content });
      } else {
        throw new Error("Invalid chat provider selected.");
      }
    } catch (error: any) {
      console.error('Chat Error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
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
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
