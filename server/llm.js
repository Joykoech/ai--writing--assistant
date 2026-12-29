// server/llm.js
require('dotenv').config();
const Anthropic = require('@anthropic-ai/sdk');
const OpenAI = require('openai');

const DEFAULT_PROVIDER = process.env.DEFAULT_LLM_PROVIDER || 'anthropic';

const DEFAULT_MODELS = {
  anthropic:
    process.env.DEFAULT_ANTHROPIC_MODEL ||
    process.env.ANTHROPIC_MODEL ||
    'claude-sonnet-5-5',
  openai:
    process.env.DEFAULT_OPENAI_MODEL ||
    process.env.OPENAI_MODEL ||
    'gpt-4o',
  nvidia:
    process.env.DEFAULT_NVIDIA_MODEL ||
    process.env.NVIDIA_MODEL ||
    'nvidia/nemotron-3.5-super-vl-120b-a12b',
};

const NVIDIA_BASE_URL =
  process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1';

const PLACEHOLDER_KEYS = [
  'sk-ant-api03-your-key-here',
  'sk-proj-your-key-here',
  'nvapi-your-key-here',
  '',
];

const PROVIDER_ENV_KEYS = {
  anthropic: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
  nvidia: 'NVIDIA_API_KEY',
};

function isKeyConfigured(provider) {
  const envVar = PROVIDER_ENV_KEYS[provider];
  const key = envVar ? process.env[envVar] : '';
  if (!key) return false;
  return !PLACEHOLDER_KEYS.includes(key.trim());
}

function getAnthropicClient() {
  if (!isKeyConfigured('anthropic')) {
    const err = new Error(
      'ANTHROPIC_API_KEY is not configured. Add a valid key to server/.env and restart the server.'
    );
    err.statusCode = 400;
    throw err;
  }
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

function getOpenAIClient() {
  if (!isKeyConfigured('openai')) {
    const err = new Error(
      'OPENAI_API_KEY is not configured. Add a valid key to server/.env and restart the server.'
    );
    err.statusCode = 400;
    throw err;
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

function getNvidiaClient() {
  if (!isKeyConfigured('nvidia')) {
    const err = new Error(
      'NVIDIA_API_KEY is not configured. Add a valid key to server/.env and restart the server.'
    );
    err.statusCode = 400;
    throw err;
  }
  return new OpenAI({
    apiKey: process.env.NVIDIA_API_KEY,
    baseURL: NVIDIA_BASE_URL,
  });
}

function getAvailableProviders() {
  return [
    {
      id: 'anthropic',
      label: 'Claude (Anthropic)',
      model: DEFAULT_MODELS.anthropic,
      configured: isKeyConfigured('anthropic'),
    },
    {
      id: 'openai',
      label: 'GPT (OpenAI)',
      model: DEFAULT_MODELS.openai,
      configured: isKeyConfigured('openai'),
    },
    {
      id: 'nvidia',
      label: 'NVIDIA (Nemotron)',
      model: DEFAULT_MODELS.nvidia,
      configured: isKeyConfigured('nvidia'),
    },
  ];
}

async function callAnthropic({ model, system, messages, maxTokens }) {
  const client = getAnthropicClient();
  const payload = {
    model,
    max_tokens: maxTokens,
    system: system || undefined,
    messages,
  };
  const response = await client.messages.create(payload);

  const textBlock = response.content.find((block) => block.type === 'text');

  return {
    text: textBlock ? textBlock.text : '',
    model: response.model,
    provider: 'anthropic',
    usage: {
      input: response.usage.input_tokens,
      output: response.usage.output_tokens,
      total: response.usage.input_tokens + response.usage.output_tokens,
    },
    finished: response.stop_reason === 'end_turn',
  };
}

async function callOpenAICompatible({
  client,
  provider,
  model,
  system,
  messages,
  temperature,
  maxTokens,
  extraBody,
}) {
  const apiMessages = [];
  if (system) apiMessages.push({ role: 'system', content: system });
  apiMessages.push(...messages);

  const completion = await client.chat.completions.create({
    model,
    max_tokens: maxTokens,
    temperature,
    messages: apiMessages,
    ...extraBody,
  });

  const choice = completion.choices[0];

  return {
    text: choice.message.content || '',
    model: completion.model,
    provider,
    usage: {
      input: completion.usage?.prompt_tokens || 0,
      output: completion.usage?.completion_tokens || 0,
      total: completion.usage?.total_tokens || 0,
    },
    finished: choice.finish_reason === 'stop',
  };
}

async function callOpenAI(options) {
  return callOpenAICompatible({
    client: getOpenAIClient(),
    provider: 'openai',
    ...options,
  });
}

async function callNvidia(options) {
  const extraBody = options.model.toLowerCase().includes('nemotron')
    ? { chat_template_kwargs: { enable_thinking: false } }
    : undefined;
  return callOpenAICompatible({
    client: getNvidiaClient(),
    provider: 'nvidia',
    ...options,
    extraBody,
  });
}

async function generateResponse({
  provider = DEFAULT_PROVIDER,
  model,
  system,
  messages,
  temperature = 0.7,
  maxTokens = 1024,
}) {
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    const err = new Error('messages must be a non-empty array');
    err.statusCode = 400;
    throw err;
  }

  if (!['anthropic', 'openai', 'nvidia'].includes(provider)) {
    const err = new Error(`Unsupported provider: ${provider}`);
    err.statusCode = 400;
    throw err;
  }

  const selectedModel = model || DEFAULT_MODELS[provider];

  const options = {
    model: selectedModel,
    system,
    messages,
    temperature: Math.max(
      0,
      Math.min(provider === 'anthropic' ? 1 : 2, temperature)
    ),
    maxTokens: Math.min(maxTokens, 4096),
  };

  switch (provider) {
    case 'anthropic':
      return await callAnthropic(options);
    case 'openai':
      return await callOpenAI(options);
    case 'nvidia':
      return await callNvidia(options);
  }
}

module.exports = {
  generateResponse,
  getAvailableProviders,
  isKeyConfigured,
  DEFAULT_PROVIDER,
  DEFAULT_MODELS,
};
