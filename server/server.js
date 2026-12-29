// server/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const {
  generateResponse,
  getAvailableProviders,
  DEFAULT_PROVIDER,
} = require('./llm');
const {
  getSystemPrompt,
  buildGenerationPrompt,
  LENGTH_CONFIG,
  PROMPT_TEMPLATES,
  REFINEMENT_SYSTEM_PROMPT,
} = require('./prompts');
const {
  insertDraft,
  getDrafts,
  getDraftById,
  updateDraft,
  deleteDraft,
  insertConversation,
  linkConversationToDraft,
  getConversationById,
  insertMessage,
  getConversationMessages,
  insertUsageLog,
  getUsageSummary,
} = require('./db');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const VALID_TYPES = ['blog', 'email', 'social'];
const VALID_TONES = ['formal', 'casual', 'persuasive'];
const VALID_LENGTHS = ['short', 'medium', 'long'];
const VALID_PROVIDERS = ['anthropic', 'openai', 'nvidia'];

function formatApiError(error, fallbackMessage) {
  if (error?.statusCode && error.statusCode < 500) {
    return { status: error.statusCode, message: error.message };
  }
  if (error?.status === 400 || error?.status === 404) {
    return {
      status: error.status,
      message:
        error?.error?.error?.message || error?.message || fallbackMessage,
    };
  }
  if (error?.status === 401) {
    return {
      status: 401,
      message: 'Authentication failed. Check your API key in server/.env.',
    };
  }
  if (error?.status === 429) {
    return {
      status: 429,
      message: 'Rate limit exceeded with the AI provider. Please wait and try again.',
    };
  }
  return { status: 500, message: fallbackMessage };
}

// Health check + provider status
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    defaultProvider: DEFAULT_PROVIDER,
    providers: getAvailableProviders(),
  });
});

// Prompt templates library
app.get('/api/templates', (req, res) => {
  res.json({ templates: PROMPT_TEMPLATES });
});

// Usage tracking summary
app.get('/api/usage', (req, res) => {
  try {
    res.json(getUsageSummary());
  } catch (error) {
    console.error('Usage fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch usage statistics.' });
  }
});

// Generate content
app.post('/api/generate', async (req, res) => {
  try {
    const {
      topic,
      contentType = 'blog',
      tone = 'casual',
      length = 'medium',
      provider,
    } = req.body;

    if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
      return res.status(400).json({ error: 'Topic is required.' });
    }

    if (topic.trim().length > 2000) {
      return res.status(400).json({ error: 'Topic must be 2000 characters or fewer.' });
    }

    if (!VALID_TYPES.includes(contentType)) {
      return res.status(400).json({
        error: `Invalid content type. Use: ${VALID_TYPES.join(', ')}`,
      });
    }

    if (!VALID_TONES.includes(tone)) {
      return res.status(400).json({
        error: `Invalid tone. Use: ${VALID_TONES.join(', ')}`,
      });
    }

    if (!VALID_LENGTHS.includes(length)) {
      return res.status(400).json({
        error: `Invalid length. Use: ${VALID_LENGTHS.join(', ')}`,
      });
    }

    if (provider !== undefined && provider !== null && provider !== '') {
      if (!VALID_PROVIDERS.includes(provider)) {
        return res.status(400).json({
          error: `Invalid provider. Use: ${VALID_PROVIDERS.join(', ')}`,
        });
      }
    }

    const selectedProvider = provider || DEFAULT_PROVIDER;
    const systemPrompt = getSystemPrompt(contentType, tone);
    const userPrompt = buildGenerationPrompt(topic, contentType, tone, length);
    const lengthConfig = LENGTH_CONFIG[length];

    const response = await generateResponse({
      provider: selectedProvider,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
      temperature: 0.7,
      maxTokens: lengthConfig.maxTokens,
    });

    // Save conversation history for multi-turn refinement
    const conversationId = uuidv4();
    insertConversation.run(conversationId, null, contentType);
    insertMessage.run(conversationId, 'user', userPrompt);
    insertMessage.run(conversationId, 'assistant', response.text);

    // Log token usage
    insertUsageLog.run(
      response.provider,
      response.model,
      contentType,
      'generate',
      response.usage.input,
      response.usage.output,
      response.usage.total
    );

    res.json({
      content: response.text,
      conversationId,
      contentType,
      tone,
      length,
      topic: topic.trim(),
      provider: response.provider,
      model: response.model,
      usage: response.usage,
      finished: response.finished,
    });
  } catch (error) {
    console.error('Generation error:', error);
    const formatted = formatApiError(
      error,
      'Failed to generate content. Please try again.'
    );
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Continue conversation (refine content)
app.post('/api/chat', async (req, res) => {
  try {
    const { conversationId, message, provider } = req.body;

    if (!conversationId || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        error: 'conversationId and a non-empty message are required.',
      });
    }

    if (provider !== undefined && provider !== null && provider !== '') {
      if (!VALID_PROVIDERS.includes(provider)) {
        return res.status(400).json({
          error: `Invalid provider. Use: ${VALID_PROVIDERS.join(', ')}`,
        });
      }
    }

    const conversation = getConversationById.get(conversationId);
    const history = getConversationMessages.all(conversationId);
    if (!conversation || history.length === 0) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }

    const trimmedMessage = message.trim();
    const messages = [
      ...history.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: trimmedMessage },
    ];

    const selectedProvider = provider || DEFAULT_PROVIDER;
    const response = await generateResponse({
      provider: selectedProvider,
      system: REFINEMENT_SYSTEM_PROMPT,
      messages,
      temperature: 0.7,
      maxTokens: 2000,
    });

    insertMessage.run(conversationId, 'user', trimmedMessage);
    insertMessage.run(conversationId, 'assistant', response.text);

    insertUsageLog.run(
      response.provider,
      response.model,
      conversation.content_type || 'blog',
      'refine',
      response.usage.input,
      response.usage.output,
      response.usage.total
    );

    res.json({
      content: response.text,
      conversationId,
      provider: response.provider,
      model: response.model,
      usage: response.usage,
      finished: response.finished,
    });
  } catch (error) {
    console.error('Chat error:', error);
    const formatted = formatApiError(
      error,
      'Failed to process message. Please try again.'
    );
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Get conversation history
app.get('/api/conversations/:id', (req, res) => {
  try {
    const conversation = getConversationById.get(req.params.id);
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }
    const messages = getConversationMessages.all(req.params.id);
    res.json({ conversation, messages });
  } catch (error) {
    console.error('Conversation fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch conversation.' });
  }
});

// Save draft
app.post('/api/drafts', (req, res) => {
  try {
    const {
      title,
      content,
      contentType,
      tone,
      length,
      topic,
      provider,
      model,
      tokensUsed,
      conversationId,
    } = req.body;

    if (
      !title ||
      typeof title !== 'string' ||
      !title.trim() ||
      !content ||
      typeof content !== 'string' ||
      !content.trim()
    ) {
      return res.status(400).json({ error: 'Title and content are required.' });
    }

    const id = uuidv4();
    insertDraft.run(
      id,
      title.trim(),
      content,
      VALID_TYPES.includes(contentType) ? contentType : 'blog',
      VALID_TONES.includes(tone) ? tone : 'casual',
      VALID_LENGTHS.includes(length) ? length : 'medium',
      typeof topic === 'string' ? topic : '',
      provider || null,
      model || null,
      Number.isFinite(tokensUsed) ? tokensUsed : 0
    );

    if (conversationId) {
      linkConversationToDraft.run(id, conversationId);
    }

    const savedDraft = getDraftById.get(id);
    res.status(201).json({
      id,
      draft: savedDraft,
      message: 'Draft saved successfully.',
    });
  } catch (error) {
    console.error('Save error:', error);
    res.status(500).json({ error: 'Failed to save draft.' });
  }
});

// Get all drafts
app.get('/api/drafts', (req, res) => {
  try {
    const drafts = getDrafts.all();
    res.json({ drafts });
  } catch (error) {
    console.error('Fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch drafts.' });
  }
});

// Get single draft
app.get('/api/drafts/:id', (req, res) => {
  try {
    const draft = getDraftById.get(req.params.id);
    if (!draft) {
      return res.status(404).json({ error: 'Draft not found.' });
    }
    res.json({ draft });
  } catch (error) {
    console.error('Fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch draft.' });
  }
});

// Update draft content / title
app.patch('/api/drafts/:id', (req, res) => {
  try {
    const draft = getDraftById.get(req.params.id);
    if (!draft) {
      return res.status(404).json({ error: 'Draft not found.' });
    }

    const { content, title } = req.body;
    const nextContent = typeof content === 'string' ? content : draft.content;
    const nextTitle =
      typeof title === 'string' && title.trim() ? title.trim() : draft.title;

    if (!nextContent.trim()) {
      return res.status(400).json({ error: 'Content cannot be empty.' });
    }

    updateDraft.run(nextContent, nextTitle, req.params.id);
    const updated = getDraftById.get(req.params.id);
    res.json({ message: 'Draft updated successfully.', draft: updated });
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({ error: 'Failed to update draft.' });
  }
});

// Delete draft
app.delete('/api/drafts/:id', (req, res) => {
  try {
    const draft = getDraftById.get(req.params.id);
    if (!draft) {
      return res.status(404).json({ error: 'Draft not found.' });
    }

    deleteDraft.run(req.params.id);
    res.json({ message: 'Draft deleted successfully.' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ error: 'Failed to delete draft.' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`AI Writing Assistant API running on http://localhost:${PORT}`);
});
