import express from 'express';
import { createServer as createViteServer } from 'vite';
import OpenAI from 'openai';
import path from 'path';
import cors from 'cors';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API routes FIRST
  app.post('/api/improve-script', async (req, res) => {
    try {
      const { script, style } = req.body;
      
      const apiKey = process.env.NVIDIA_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: 'NVIDIA_API_KEY environment variable is not set. Please configure it in the secrets panel.' });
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
        model: "z-ai/glm4.7", // Using the model from your original script
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        max_tokens: 4000,
      });

      res.json({ result: completion.choices[0].message.content });
    } catch (error: any) {
      console.error('Error calling NVIDIA API:', error);
      
      let errorMessage = error.message || 'An error occurred while processing the script.';
      if (error.status === 403 || errorMessage.includes('403')) {
        errorMessage = 'Permission Denied (403): Your NVIDIA API key is invalid, expired, or does not have access to this model. Please check your API key in the Secrets panel.';
      }

      res.status(error.status || 500).json({ error: errorMessage });
    }
  });

  // Helper function to query Hugging Face Inference API
  async function queryHuggingFace(model: string, data: any, apiKey: string) {
    let retries = 3;
    while (retries > 0) {
      const response = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
        headers: { 
          Authorization: `Bearer ${apiKey}`, 
          "Content-Type": "application/json" 
        },
        method: "POST",
        body: JSON.stringify(data),
      });

      if (response.status === 503) {
        // Model is loading, wait and retry
        const result = await response.json();
        const waitTime = result.estimated_time || 10;
        console.log(`Model ${model} is loading, waiting ${waitTime} seconds...`);
        await new Promise(resolve => setTimeout(resolve, waitTime * 1000));
        retries--;
        continue;
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Hugging Face API Error (${response.status}): ${errorText}`);
      }

      return response;
    }
    throw new Error(`Model ${model} failed to load after multiple attempts.`);
  }

  // Asset Generation Endpoints
  app.post('/api/generate-image', async (req, res) => {
    try {
      const apiKey = process.env.HUGGINGFACE_API_KEY;
      if (!apiKey) throw new Error("HUGGINGFACE_API_KEY is not set in the Secrets panel.");

      // Using Stable Diffusion XL for high quality character consistency
      const response = await queryHuggingFace("stabilityai/stable-diffusion-xl-base-1.0", { inputs: req.body.prompt }, apiKey);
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
      const apiKey = process.env.HUGGINGFACE_API_KEY;
      if (!apiKey) throw new Error("HUGGINGFACE_API_KEY is not set in the Secrets panel.");

      // Using Zeroscope as requested!
      const response = await queryHuggingFace("cerspense/zeroscope_v2_576w", { inputs: req.body.prompt }, apiKey);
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
      const apiKey = process.env.HUGGINGFACE_API_KEY;
      if (!apiKey) throw new Error("HUGGINGFACE_API_KEY is not set in the Secrets panel.");

      // Using a fast, free Text-to-Speech model
      const response = await queryHuggingFace("espnet/kan-bayashi_ljspeech_vits", { inputs: req.body.prompt }, apiKey);
      const buffer = Buffer.from(await response.arrayBuffer());
      const base64 = `data:audio/flac;base64,${buffer.toString('base64')}`;
      
      res.json({ result: base64 });
    } catch (error: any) {
      console.error('Audio Generation Error:', error);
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
