import { useEffect, useState } from 'react';

const API_BASE = 'http://localhost:3001/api';

function TemplateLibrary({ onUseTemplate }) {
  const [templates, setTemplates] = useState([]);
  const [category, setCategory] = useState('All');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const res = await fetch(`${API_BASE}/templates`);
        if (!res.ok) throw new Error('Failed to load templates.');
        const data = await res.json();
        setTemplates(data.templates || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
    loadTemplates();
  }, []);

  if (isLoading) {
    return (
      <div className="card loading">
        <div className="spinner" />
        <p>Loading templates...</p>
      </div>
    );
  }

  if (error) {
    return <div className="card error-state">{error}</div>;
  }

  const categories = ['All', ...new Set(templates.map((t) => t.category))];
  const visible =
    category === 'All'
      ? templates
      : templates.filter((t) => t.category === category);

  return (
    <div className="templates-section">
      <div className="section-header">
        <div>
          <h2>Prompt Templates Library</h2>
          <p className="muted">
            Kickstart your writing with tested briefs for common workflows.
          </p>
        </div>
        <div className="filter-pills">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`pill ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="template-grid">
        {visible.map((template) => (
          <div key={template.id} className="card template-card">
            <div className="badge-row">
              <span className="badge badge-accent">{template.category}</span>
              <span className="badge">{template.contentType}</span>
              <span className="badge">{template.tone}</span>
              <span className="badge">{template.length}</span>
            </div>
            <h3>{template.name}</h3>
            <p className="muted">{template.description}</p>
            <p className="template-topic">{template.topic}</p>
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => onUseTemplate(template)}
            >
              Use Template
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default TemplateLibrary;
