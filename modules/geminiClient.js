require('dotenv').config();
const axios = require('axios');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const llmRegistry = require('../config/llm_registry.json');
const { scoreInsight } = require('./scoreInsight');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'models/gemini-1.5-pro-002';
const cachePath = path.join(__dirname, '../cache/gemini_cache.json');

// 🔒 Hash the prompt to create a unique cache key
function hashPrompt(prompt) {
  return crypto.createHash('sha256').update(prompt).digest('hex');
}

// 📦 Load and save cache
function loadCache() {
  if (!fs.existsSync(cachePath)) return {};
  return JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
}

function saveCache(cache) {
  fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2));
}

// 🧠 Query a specific local model
async function queryModel(prompt, modelName) {
  const start = performance.now();
  const res = await axios.post(`${llmRegistry.host}/api/generate`, {
    model: modelName,
    prompt,
    stream: llmRegistry.stream
  });
  const end = performance.now();
  const duration = ((end - start) / 1000).toFixed(2);

  fs.appendFileSync('logs/llm_latency.txt', `${Date.now()} | ${modelName} | ${duration}s\n`);

  const reply = res.data.response.trim();
  const insightScore = scoreInsight(reply);

  fs.appendFileSync('logs/llm_insight_scores.txt',
    `${Date.now()} | ${modelName} | Score: ${insightScore.total} | ${insightScore.label} | Clarity: ${insightScore.clarity} | Relevance: ${insightScore.relevance} | Tactical: ${insightScore.tactical}\n`
  );

  return { response: reply, latency: parseFloat(duration) };
}

// 🔁 Try fallback models in order
async function runLocalLLM(prompt) {
  for (const model of llmRegistry.models) {
    console.log(`🧠 Trying ${model.name}...`);
    try {
      const { response, latency } = await queryModel(prompt, model.name);
      if (latency <= model.max_latency) {
        console.log(`✅ ${model.name} responded in ${latency}s`);
        return response;
      } else {
        console.log(`⚠️ ${model.name} too slow (${latency}s > ${model.max_latency}s), trying next...`);
      }
    } catch (err) {
      console.error(`❌ ${model.name} failed:`, err.message);
    }
  }

  return '❌ All fallback models failed or were too slow';
}

// 🚀 Send prompt to Gemini or fallback to local LLM
const sendPrompt = async (prompt) => {
  const hash = hashPrompt(prompt);
  const cache = loadCache();

  if (cache[hash]) {
    console.log('⚡ Loaded Gemini response from cache');
    return cache[hash];
  }

  const url = `https://generativelanguage.googleapis.com/v1/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;
  console.log('🔗 Gemini model:', GEMINI_MODEL);

  try {
    const res = await axios.post(url, {
      contents: [{ parts: [{ text: prompt }] }]
    });

    const reply = res.data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply) throw new Error('No valid response from Gemini');

    cache[hash] = reply;
    saveCache(cache);

    return reply;
  } catch (err) {
    console.error('❌ Gemini API error:', err.response?.status, err.response?.data || err.message);

    if (cache[hash]) {
      console.log('🧠 Fallback: using cached Gemini response');
      return cache[hash];
    }

    console.log('🧠 Fallback: querying local LLM');
    return await runLocalLLM(prompt);
  }
};

module.exports = { sendPrompt };