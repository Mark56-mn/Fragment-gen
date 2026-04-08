const http = require('http');

async function testEndpoint(path, body) {
  return new Promise((resolve) => {
    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({ status: res.statusCode, data: data });
      });
    });
    req.on('error', (e) => resolve({ status: 'ERROR', data: e.message }));
    req.write(JSON.stringify(body));
    req.end();
  });
}

async function runTests() {
  console.log("Starting API Tests...\n");

  console.log("1. Testing /api/improve-script (Expect 500/403 if NVIDIA key is invalid/missing)");
  const scriptRes = await testEndpoint('/api/improve-script', { script: "A test script", style: "Cinematic" });
  console.log(`Status: ${scriptRes.status}\nResponse: ${scriptRes.data}\n`);

  console.log("2. Testing /api/chat with Gemini (Expect 200 since Gemini key is auto-injected)");
  const chatRes = await testEndpoint('/api/chat', { messages: [{role: "user", content: "Say 'test successful'"}], provider: "gemini" });
  console.log(`Status: ${chatRes.status}\nResponse: ${chatRes.data}\n`);

  console.log("3. Testing /api/generate-image (Expect 500 complaining about missing Hugging Face key)");
  const imgRes = await testEndpoint('/api/generate-image', { prompt: "A test image", hfKey: "" });
  console.log(`Status: ${imgRes.status}\nResponse: ${imgRes.data}\n`);

  console.log("4. Testing /api/generate-audio with ElevenLabs (Expect 500 complaining about missing ElevenLabs key)");
  const audioRes = await testEndpoint('/api/generate-audio', { prompt: "Test audio", model: "elevenlabs", elevenLabsKey: "" });
  console.log(`Status: ${audioRes.status}\nResponse: ${audioRes.data}\n`);
}

runTests();
