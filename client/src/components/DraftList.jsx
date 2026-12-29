import { useEffect, useState } from 'react';

const API_BASE = 'http://localhost:3001/api';

function DraftList() {
  const [drafts, setDrafts] = useState([]);
  const [selectedDraft, setSelectedDraft] = useState(null);
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [statusMessage, setStatusMessage] = useState(null);

  useEffect(() => {
    fetchDrafts();
  }, []);

  const fetchDrafts = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE}/drafts`);
      if (!response.ok) throw new Error('Failed to load saved drafts.');
      const data = await response.json();
      setDrafts(data.drafts || []);
      if (data.drafts?.length > 0 && !selectedDraft) {
        setSelectedDraft(data.drafts[0]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectDraft = (draft) => {
    setSelectedDraft(draft);
    setIsEditing(false);
    setStatusMessage(null);
  };

  const handleStartEdit = () => {
    if (!selectedDraft) return;
    setEditTitle(selectedDraft.title);
    setEditContent(selectedDraft.content);
    setIsEditing(true);
    setStatusMessage(null);
  };

  const handleSaveEdit = async () => {
    if (!selectedDraft || !editContent.trim()) return;
    try {
      const response = await fetch(`${API_BASE}/drafts/${selectedDraft.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle.trim() || selectedDraft.title,
          content: editContent,
        }),
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to update draft.');
      }
      const data = await response.json();
      setDrafts((prev) =>
        prev.map((d) => (d.id === selectedDraft.id ? data.draft : d))
      );
      setSelectedDraft(data.draft);
      setIsEditing(false);
      setStatusMessage('Draft updated.');
      setTimeout(() => setStatusMessage(null), 2500);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this draft?')) return;
    try {
      const response = await fetch(`${API_BASE}/drafts/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete draft.');
      const nextDrafts = drafts.filter((d) => d.id !== id);
      setDrafts(nextDrafts);
      if (selectedDraft?.id === id) {
        setSelectedDraft(nextDrafts[0] || null);
        setIsEditing(false);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleExport = (draft) => {
    const filename = `${draft.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'draft'}.md`;
    const blob = new Blob([draft.content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredDrafts = drafts.filter((draft) => {
    const matchesType =
      filterType === 'all' || draft.content_type === filterType;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      draft.title.toLowerCase().includes(q) ||
      draft.content.toLowerCase().includes(q) ||
      (draft.topic || '').toLowerCase().includes(q);
    return matchesType && matchesQuery;
  });

  if (isLoading) {
    return (
      <div className="card loading">
        <div className="spinner" />
        <p>Loading saved drafts...</p>
      </div>
    );
  }

  return (
    <div className="drafts-layout">
      <div className="card drafts-list">
        <div className="card-header-inline">
          <h3>Saved Drafts ({filteredDrafts.length})</h3>
          <button className="btn btn-ghost btn-sm" onClick={fetchDrafts}>
            Refresh
          </button>
        </div>

        <input
          type="text"
          className="search-input"
          placeholder="Search drafts..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />

        <div className="filter-pills">
          {['all', 'blog', 'email', 'social'].map((type) => (
            <button
              key={type}
              type="button"
              className={`pill ${filterType === type ? 'active' : ''}`}
              onClick={() => setFilterType(type)}
            >
              {type}
            </button>
          ))}
        </div>

        {error && <div className="warning-banner">{error}</div>}

        {filteredDrafts.length === 0 ? (
          <p className="muted empty-list">
            {drafts.length === 0
              ? 'No drafts saved yet. Generate some content and save it.'
              : 'No drafts match your search filter.'}
          </p>
        ) : (
          <ul>
            {filteredDrafts.map((draft) => (
              <li
                key={draft.id}
                className={selectedDraft?.id === draft.id ? 'selected' : ''}
                onClick={() => handleSelectDraft(draft)}
              >
                <div className="draft-item-top">
                  <strong>{draft.title}</strong>
                  <button
                    className="delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(draft.id);
                    }}
                  >
                    Delete
                  </button>
                </div>
                <span className="draft-meta">
                  {draft.content_type} &middot; {draft.tone} &middot;{' '}
                  {new Date(draft.created_at).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card draft-preview">
        {selectedDraft ? (
          <>
            <div className="content-header">
              {isEditing ? (
                <input
                  type="text"
                  className="edit-title-input"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              ) : (
                <h3>{selectedDraft.title}</h3>
              )}
              <div className="draft-preview-actions">
                {isEditing ? (
                  <>
                    <button className="btn btn-primary btn-sm" onClick={handleSaveEdit}>
                      Save Changes
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setIsEditing(false)}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button className="btn btn-secondary btn-sm" onClick={handleStartEdit}>
                      Edit
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleExport(selectedDraft)}
                    >
                      Export .md
                    </button>
                  </>
                )}
              </div>
            </div>

            {statusMessage && <div className="success-banner">{statusMessage}</div>}

            <div className="draft-meta-bar">
              <span>Type: {selectedDraft.content_type}</span>
              <span>Tone: {selectedDraft.tone}</span>
              <span>Provider: {selectedDraft.provider || 'N/A'}</span>
              <span>Tokens: {selectedDraft.tokens_used || 0}</span>
            </div>

            {isEditing ? (
              <textarea
                className="content-editor"
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                rows={16}
              />
            ) : (
              <div className="content-body">
                <pre>{selectedDraft.content}</pre>
              </div>
            )}
          </>
        ) : (
          <div className="empty">
            <p className="muted">Select a draft from the list to preview it.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default DraftList;
