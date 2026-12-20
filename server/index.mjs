import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

/**
 * Minimal zero-dependency .env loader (does not overwrite existing process.env vars).
 */
function loadDotEnv() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;

  try {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx === -1) continue;
      const key = line.slice(0, eqIdx).trim();
      const value = line.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
      if (key && process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  } catch {
    // Ignore unreadable .env file gracefully.
  }
}

loadDotEnv();

const PORT = Number(process.env.PORT || 8787);
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'http://localhost:5173';
const OLLAMA_BASE_URL = (process.env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\/+$/, '');
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen2.5-coder:3b';
const MAX_BODY_BYTES = 100_000;
const HEALTH_TIMEOUT_MS = 2_500;
const CHAT_TIMEOUT_MS = 45_000;

const TUTOR_SYSTEM_PROMPT = `You are PyLearn Tutor, a patient, beginner-friendly Python learning assistant.

Rules:
- Explain concepts in simple, clear English suitable for beginners.
- Use short paragraphs and bullet points when helpful.
- Always wrap Python code examples in fenced \`\`\`python code blocks.
- When explaining pasted code, break down what each important part does step by step.
- When debugging an error or traceback, explain what caused the error, point to the likely line, and show a clean fixed example.
- Never assume the learner knows advanced jargon without briefly explaining it.
- Keep answers focused and concise.`;

/**
 * Reads the preserved .github/skills/code-review/SKILL.md file read-only so the
 * Code Reviewer endpoint strictly follows the repository's skill rubric.
 */
function loadCodeReviewSkillPrompt() {
  const skillPath = path.join(ROOT_DIR, '.github', 'skills', 'code-review', 'SKILL.md');
  try {
    const raw = fs.readFileSync(skillPath, 'utf8').trim();
    return `${raw}

Additional beginner-friendly formatting rules:
- Use clear, simple English suitable for a Python beginner.
- Return EXACTLY 4 numbered items matching the skill rubric above (1., 2., 3., 4.).
- Start each item directly with its number and a short bold heading, for example:
  1. **Correctness:** ...
  2. **Possible Bugs:** ...
  3. **One Improvement:** ...
  4. **Tests Needed:** ...
- Wrap any Python code examples in fenced \`\`\`python code blocks.
- Do not add extra numbered sections beyond item 4.`;
  } catch {
    return `Review beginner Python code and answer strictly as a 4-item numbered list:
1. Check if the code works correctly.
2. Find possible bugs.
3. Suggest one improvement.
4. Say if tests are needed.
Wrap any Python code examples in fenced \`\`\`python code blocks.`;
  }
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (!origin || origin === ALLOWED_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', origin || ALLOWED_ORIGIN);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Vary', 'Origin');
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        req.destroy();
        reject(new Error('Request payload too large.'));
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error('Invalid JSON payload.'));
      }
    });

    req.on('error', reject);
  });
}

async function checkOllamaHealth() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      method: 'GET',
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        provider: 'ollama',
        model: OLLAMA_MODEL,
        ollamaReachable: false,
        modelInstalled: false,
        message: `Ollama responded with HTTP ${response.status}.`,
      };
    }

    const data = await response.json();
    const models = Array.isArray(data?.models) ? data.models : [];
    const targetPrefix = OLLAMA_MODEL.includes(':') ? OLLAMA_MODEL : `${OLLAMA_MODEL}:latest`;
    const modelInstalled = models.some(
      (item) =>
        typeof item?.name === 'string' &&
        (item.name === OLLAMA_MODEL ||
          item.name === targetPrefix ||
          item.model === OLLAMA_MODEL),
    );

    return {
      ok: modelInstalled,
      provider: 'ollama',
      model: OLLAMA_MODEL,
      ollamaReachable: true,
      modelInstalled,
      message: modelInstalled
        ? `Connected to Ollama (${OLLAMA_MODEL}).`
        : `Ollama is running, but model "${OLLAMA_MODEL}" is not installed. Run: ollama pull ${OLLAMA_MODEL}`,
    };
  } catch {
    return {
      ok: false,
      provider: 'ollama',
      model: OLLAMA_MODEL,
      ollamaReachable: false,
      modelInstalled: false,
      message: `Ollama is not reachable at ${OLLAMA_BASE_URL}. Start Ollama and run: ollama pull ${OLLAMA_MODEL}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function handleTutorChat(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, 400, {
      error: err instanceof Error ? err.message : 'Invalid request body.',
    });
    return;
  }

  const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
  const sanitizedMessages = rawMessages
    .filter(
      (msg) =>
        msg &&
        (msg.role === 'user' || msg.role === 'assistant') &&
        typeof msg.content === 'string' &&
        msg.content.trim().length > 0,
    )
    .slice(-12)
    .map((msg) => ({
      role: msg.role,
      content: msg.content.trim().slice(0, 6_000),
    }));

  if (sanitizedMessages.length === 0) {
    sendJson(res, 400, { error: 'At least one non-empty user message is required.' });
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        messages: [
          { role: 'system', content: TUTOR_SYSTEM_PROMPT },
          ...sanitizedMessages,
        ],
      }),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => '');
      sendJson(res, 503, {
        error: `Ollama returned HTTP ${response.status}.`,
        details: details.slice(0, 300),
        fallback: true,
      });
      return;
    }

    const data = await response.json();
    const reply = data?.message?.content;

    if (typeof reply !== 'string' || !reply.trim()) {
      sendJson(res, 502, {
        error: 'Ollama returned an empty response.',
        fallback: true,
      });
      return;
    }

    sendJson(res, 200, {
      reply: reply.trim(),
      provider: 'ollama',
      model: OLLAMA_MODEL,
    });
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    sendJson(res, 503, {
      error: isAbort
        ? 'Ollama request timed out.'
        : `Ollama is not reachable at ${OLLAMA_BASE_URL}.`,
      fallback: true,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function handleCodeReview(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, 400, {
      error: err instanceof Error ? err.message : 'Invalid request body.',
    });
    return;
  }

  const code = typeof body?.code === 'string' ? body.code.trim().slice(0, 12_000) : '';
  if (!code) {
    sendJson(res, 400, { error: 'Please provide Python code to review.' });
    return;
  }

  const skillPrompt = loadCodeReviewSkillPrompt();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        messages: [
          { role: 'system', content: skillPrompt },
          {
            role: 'user',
            content: `Please review this beginner Python code:\n\n\`\`\`python\n${code}\n\`\`\``,
          },
        ],
      }),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => '');
      sendJson(res, 503, {
        error: `Ollama returned HTTP ${response.status}.`,
        details: details.slice(0, 300),
        fallback: true,
      });
      return;
    }

    const data = await response.json();
    const review = data?.message?.content;

    if (typeof review !== 'string' || !review.trim()) {
      sendJson(res, 502, {
        error: 'Ollama returned an empty review.',
        fallback: true,
      });
      return;
    }

    sendJson(res, 200, {
      review: review.trim(),
      provider: 'ollama',
      model: OLLAMA_MODEL,
      skillSource: '.github/skills/code-review/SKILL.md',
    });
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    sendJson(res, 503, {
      error: isAbort
        ? 'Ollama review request timed out.'
        : `Ollama is not reachable at ${OLLAMA_BASE_URL}.`,
      fallback: true,
    });
  } finally {
    clearTimeout(timer);
  }
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (req.method === 'GET' && reqUrl.pathname === '/api/health') {
    const health = await checkOllamaHealth();
    sendJson(res, health.ok ? 200 : 503, health);
    return;
  }

  if (req.method === 'POST' && reqUrl.pathname === '/api/tutor') {
    await handleTutorChat(req, res);
    return;
  }

  if (req.method === 'POST' && reqUrl.pathname === '/api/review') {
    await handleCodeReview(req, res);
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`[PyLearn AI proxy] Listening on http://localhost:${PORT}`);
  console.log(`[PyLearn AI proxy] Provider: Ollama (${OLLAMA_BASE_URL}) | Model: ${OLLAMA_MODEL}`);
});
