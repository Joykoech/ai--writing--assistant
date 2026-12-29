// server/prompts.js

const TONE_DESCRIPTIONS = {
  formal:
    'Professional, polished, and authoritative. Use proper grammar, avoid slang, and maintain a serious but approachable tone.',
  casual:
    'Friendly, conversational, and relaxed. Write like you are talking to a friend. Use contractions and a warm tone.',
  persuasive:
    'Compelling, action-oriented, and convincing. Use strong verbs, address the reader directly, and include clear calls to action.',
};

const LENGTH_CONFIG = {
  short: { label: 'Short', words: '150-250', maxTokens: 500 },
  medium: { label: 'Medium', words: '400-600', maxTokens: 1000 },
  long: { label: 'Long', words: '800-1200', maxTokens: 2000 },
};

const PROMPT_TEMPLATES = [
  {
    id: 'product-launch-blog',
    name: 'Product Launch Announcement',
    category: 'Marketing',
    contentType: 'blog',
    tone: 'persuasive',
    length: 'medium',
    description: 'Announce a new product or feature with clear benefits and a strong CTA.',
    topic:
      'Launching an affordable solar-powered POS device built for small retail shops in Kenya, highlighting offline mode, M-Pesa integration, and same-day onboarding.',
  },
  {
    id: 'job-posting-email',
    name: 'Job Posting Outreach',
    category: 'Recruiting',
    contentType: 'email',
    tone: 'formal',
    length: 'short',
    description: 'Reach out to prospective engineering candidates with role highlights.',
    topic:
      'Hiring a mid-level Full-Stack JavaScript Engineer (React & Node.js) for a hybrid fintech team in Nairobi, mentioning competitive pay, learning stipend, and application steps.',
  },
  {
    id: 'event-invitation-email',
    name: 'Event Invitation',
    category: 'Events',
    contentType: 'email',
    tone: 'casual',
    length: 'short',
    description: 'Invite community members to a meetup, webinar, or workshop.',
    topic:
      'Inviting local developers and founders to a Saturday morning AI Engineering & Prompt Design workshop at Nairobi Garage, featuring live demos, networking, and free coffee.',
  },
  {
    id: 'linkedin-thought-leadership',
    name: 'Thought Leadership Post',
    category: 'Social',
    contentType: 'social',
    tone: 'persuasive',
    length: 'short',
    description: 'Spark discussion on LinkedIn or X with a bold hook and crisp takeaways.',
    topic:
      'Why East African startups adopting AI-assisted customer support and internal tooling early are moving twice as fast with leaner teams.',
  },
  {
    id: 'sacco-education-blog',
    name: 'Educational Guide',
    category: 'Education',
    contentType: 'blog',
    tone: 'casual',
    length: 'long',
    description: 'Break down a practical topic with subheadings, examples, and next steps.',
    topic:
      'A practical guide to how young Kenyan professionals can combine SACCO savings with money market funds to build an emergency fund and save for their first major goal.',
  },
  {
    id: 'promo-social-launch',
    name: 'Community Promo Post',
    category: 'Social',
    contentType: 'social',
    tone: 'casual',
    length: 'short',
    description: 'Promote a new offer, cohort, or workshop with engaging social copy.',
    topic:
      'Spots are open for a 4-week beginner web development bootcamp helping students go from HTML/CSS basics to deploying their first portfolio site.',
  },
];

const REFINEMENT_SYSTEM_PROMPT =
  'You are a professional content writer. The user is refining content you previously generated. Help them improve it based on their feedback. When they ask for changes, return the complete updated content, not just the changes.';

function getSystemPrompt(contentType, tone) {
  const toneDescription = TONE_DESCRIPTIONS[tone] || TONE_DESCRIPTIONS.casual;

  const basePrompt = `You are a professional content writer. You create high-quality, original content that engages readers and achieves the writer's goals.

Tone: ${toneDescription}

Writing rules:
- Write original, engaging content
- Use clear, concise language
- Include relevant examples and details
- Avoid filler phrases and unnecessary repetition
- Make every sentence count`;

  switch (contentType) {
    case 'blog':
      return `${basePrompt}

Content type: Blog Post
- Include an engaging headline
- Use subheadings to break up the content
- Write an attention-grabbing opening paragraph
- Include practical examples or actionable advice
- End with a conclusion or call-to-action
- Use Kenyan context and examples where relevant`;

    case 'email':
      return `${basePrompt}

Content type: Email
- Include a clear subject line
- Open with an appropriate greeting
- State the purpose in the first paragraph
- Keep paragraphs short (2-3 sentences max)
- Include a clear call-to-action or next step
- Close with an appropriate sign-off`;

    case 'social':
      return `${basePrompt}

Content type: Social Media Post
- Write for maximum engagement
- Use hooks to grab attention in the first line
- Include relevant hashtags (3-5)
- Keep sentences short and punchy
- Optimized for the Kenyan/East African audience
- If appropriate, include a call-to-action (follow, share, comment)`;

    default:
      return basePrompt;
  }
}

function buildGenerationPrompt(topic, contentType, tone, length) {
  const lengthConfig = LENGTH_CONFIG[length] || LENGTH_CONFIG.medium;
  const typeLabel =
    contentType === 'blog'
      ? 'blog post'
      : contentType === 'email'
        ? 'professional email'
        : 'social media post';

  return `Write a ${typeLabel} about the following topic.

Topic: ${topic.trim()}
Tone: ${tone}
Target length: approximately ${lengthConfig.words} words.

Write the content now.`;
}

module.exports = {
  getSystemPrompt,
  buildGenerationPrompt,
  LENGTH_CONFIG,
  TONE_DESCRIPTIONS,
  PROMPT_TEMPLATES,
  REFINEMENT_SYSTEM_PROMPT,
};
