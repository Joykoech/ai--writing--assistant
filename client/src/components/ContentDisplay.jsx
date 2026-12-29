import { useEffect, useState } from 'react';

const PROVIDER_LABELS = {
  anthropic: 'Claude',
  openai: 'GPT',
  nvidia: 'NVIDIA',
};

function slugify(value) {
  return (value || 'generated-content')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);
}

function ContentDisplay({
  content,
  isLoading,
  onSave,
  onRegenerate,
  onContentChange,
}) {
  const [draftTitle, setDraftTitle] = useState('');
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setIsEditing(false);
    setShowSaveForm(false);
    setCopied(false);
  }, [content?.conversationId]);

  if (isLoading) {
    return (
      <div className="card content-display loading">
        <div className="spinner" />
        <p className="loading-title">Crafting your content...</p>
        <p className="muted">This usually takes a few seconds.</p>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="card content-display empty">
        <div className="empty-icon" aria-hidden="true">
          &#9998;
        </div>
        <h3>Your generated content will appear here</h3>
        <p className="muted">
          Enter a topic, pick your tone and length on the left, or start from a
          ready-made template.
        </p>
      </div>
    );
  }

  const wordCount = content.content
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    await onSave(draftTitle.trim());
    setDraftTitle('');
    setShowSaveForm(false);
  };

  const handleOpenSaveForm = () => {
    if (!draftTitle && content.topic) {
      setDraftTitle(content.topic.slice(0, 60));
    }
    setShowSaveForm(true);
  };

  const handleExportMarkdown = () => {
    const filename = `${slugify(draftTitle || content.topic)}.md`;
    const blob = new Blob([content.content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="card content-display">
      <div className="content-header">
        <div>
          <h3>Generated Content</h3>
          <div className="badge-row">
            <span className="badge">{content.contentType || 'blog'}</span>
            <span className="badge">{content.tone || 'casual'}</span>
            <span className="badge">{wordCount} words</span>
          </div>
        </div>
        <div className="content-meta">
          <span>
            {PROVIDER_LABELS[content.provider] || content.provider} &middot;{' '}
            {content.model}
          </span>
          <span>Tokens: {content.usage?.total ?? 0}</span>
        </div>
      </div>

      {content.finished === false && (
        <div className="warning-banner">
          This response hit the token limit and may be truncated. Ask the AI in
          the refine panel to finish it, or choose a longer length.
        </div>
      )}

      <div className="content-body">
        {isEditing ? (
          <textarea
            className="content-editor"
            value={content.content}
            onChange={(e) => onContentChange(e.target.value)}
            rows={16}
            aria-label="Edit generated content"
          />
        ) : (
          <pre>{content.content}</pre>
        )}
      </div>

      <div className="content-actions">
        <button className="btn btn-primary" onClick={handleOpenSaveForm}>
          Save Draft
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => setIsEditing((prev) => !prev)}
        >
          {isEditing ? 'Done Editing' : 'Edit'}
        </button>
        <button className="btn btn-secondary" onClick={onRegenerate}>
          Regenerate
        </button>
        <button className="btn btn-secondary" onClick={handleExportMarkdown}>
          Export .md
        </button>
        <button className="btn btn-ghost" onClick={handleCopy}>
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>

      {showSaveForm && (
        <form className="save-form" onSubmit={handleSave}>
          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            placeholder="Enter a title for this draft..."
            autoFocus
            required
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!draftTitle.trim()}
          >
            Save
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setShowSaveForm(false)}
          >
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}

export default ContentDisplay;
