import { useEffect, useState } from 'react';

function GenerateForm({
  onGenerate,
  isLoading,
  providers,
  selectedProvider,
  onProviderChange,
  templateDraft,
  onOpenTemplates,
}) {
  const [topic, setTopic] = useState('');
  const [contentType, setContentType] = useState('blog');
  const [tone, setTone] = useState('casual');
  const [length, setLength] = useState('medium');

  useEffect(() => {
    if (!templateDraft) return;
    setTopic(templateDraft.topic || '');
    setContentType(templateDraft.contentType || 'blog');
    setTone(templateDraft.tone || 'casual');
    setLength(templateDraft.length || 'medium');
  }, [templateDraft]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!topic.trim()) return;
    onGenerate({
      topic: topic.trim(),
      contentType,
      tone,
      length,
      provider: selectedProvider,
    });
  };

  return (
    <form className="card generate-form" onSubmit={handleSubmit}>
      <div className="card-header-inline">
        <h2>Brief & Settings</h2>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onOpenTemplates}
        >
          Browse Templates
        </button>
      </div>

      <div className="form-group">
        <label htmlFor="topic">Topic or Brief</label>
        <textarea
          id="topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g., Benefits of mobile banking for small businesses in Kenya"
          rows={4}
          maxLength={2000}
          required
        />
        <span className="char-count">{topic.length} / 2000</span>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="contentType">Content Type</label>
          <select
            id="contentType"
            value={contentType}
            onChange={(e) => setContentType(e.target.value)}
          >
            <option value="blog">Blog Post</option>
            <option value="email">Email</option>
            <option value="social">Social Media Post</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="tone">Tone</label>
          <select
            id="tone"
            value={tone}
            onChange={(e) => setTone(e.target.value)}
          >
            <option value="formal">Formal</option>
            <option value="casual">Casual</option>
            <option value="persuasive">Persuasive</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="length">Length</label>
          <select
            id="length"
            value={length}
            onChange={(e) => setLength(e.target.value)}
          >
            <option value="short">Short (150-250w)</option>
            <option value="medium">Medium (400-600w)</option>
            <option value="long">Long (800-1200w)</option>
          </select>
        </div>
      </div>

      <div className="form-group">
        <label>AI Provider</label>
        <div className="provider-toggle" role="radiogroup" aria-label="AI Provider">
          {(providers.length > 0
            ? providers
            : [
                { id: 'anthropic', label: 'Claude (Anthropic)', configured: true },
                { id: 'openai', label: 'GPT (OpenAI)', configured: true },
                { id: 'nvidia', label: 'NVIDIA (Nemotron)', configured: true },
              ]
          ).map((provider) => {
            const shortLabel =
              provider.id === 'anthropic'
                ? 'Claude'
                : provider.id === 'openai'
                  ? 'GPT'
                  : 'NVIDIA';
            return (
              <button
                key={provider.id}
                type="button"
                role="radio"
                aria-checked={selectedProvider === provider.id}
                className={`provider-btn ${
                  selectedProvider === provider.id ? 'active' : ''
                }`}
                onClick={() => onProviderChange(provider.id)}
              >
                <span
                  className={`status-dot ${
                    provider.configured ? 'configured' : 'missing'
                  }`}
                  title={
                    provider.configured
                      ? 'API key configured'
                      : 'API key missing in server/.env'
                  }
                />
                <span>{shortLabel}</span>
                {!provider.configured && (
                  <small className="provider-note">no key</small>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="submit"
        className="btn btn-primary btn-full"
        disabled={isLoading || !topic.trim()}
      >
        {isLoading ? 'Generating...' : 'Generate Content'}
      </button>
    </form>
  );
}

export default GenerateForm;
