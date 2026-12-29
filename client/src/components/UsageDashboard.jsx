import { useEffect, useState } from 'react';

const API_BASE = 'http://localhost:3001/api';

const PROVIDER_LABELS = {
  anthropic: 'Claude',
  openai: 'GPT',
  nvidia: 'NVIDIA',
};

function UsageDashboard() {
  const [usage, setUsage] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadUsage = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/usage`);
      if (!res.ok) throw new Error('Failed to load usage statistics.');
      const data = await res.json();
      setUsage(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsage();
  }, []);

  if (isLoading) {
    return (
      <div className="card loading">
        <div className="spinner" />
        <p>Loading token usage...</p>
      </div>
    );
  }

  if (error) {
    return <div className="card error-state">{error}</div>;
  }

  const { totals, byProvider, byContentType, recent } = usage;

  return (
    <div className="usage-section">
      <div className="section-header">
        <div>
          <h2>Usage Tracking</h2>
          <p className="muted">
            Monitor generations, refinements, and token consumption across
            providers.
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={loadUsage}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="card stat-card">
          <span className="stat-label">Total Requests</span>
          <strong className="stat-value">
            {totals.total_requests.toLocaleString()}
          </strong>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Total Tokens</span>
          <strong className="stat-value">
            {totals.total_tokens.toLocaleString()}
          </strong>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Input Tokens</span>
          <strong className="stat-value">
            {totals.input_tokens.toLocaleString()}
          </strong>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Output Tokens</span>
          <strong className="stat-value">
            {totals.output_tokens.toLocaleString()}
          </strong>
        </div>
      </div>

      <div className="usage-panels">
        <div className="card">
          <h3>By Provider & Model</h3>
          {byProvider.length === 0 ? (
            <p className="muted">No requests logged yet.</p>
          ) : (
            <table className="usage-table">
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>Model</th>
                  <th>Calls</th>
                  <th>Tokens</th>
                </tr>
              </thead>
              <tbody>
                {byProvider.map((row) => (
                  <tr key={`${row.provider}-${row.model}`}>
                    <td>{PROVIDER_LABELS[row.provider] || row.provider}</td>
                    <td className="mono">{row.model}</td>
                    <td>{row.requests}</td>
                    <td>{row.total_tokens.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h3>By Content Type</h3>
          {byContentType.length === 0 ? (
            <p className="muted">No requests logged yet.</p>
          ) : (
            <table className="usage-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Calls</th>
                  <th>Tokens</th>
                </tr>
              </thead>
              <tbody>
                {byContentType.map((row) => (
                  <tr key={row.content_type}>
                    <td className="capitalize">{row.content_type}</td>
                    <td>{row.requests}</td>
                    <td>{row.total_tokens.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Recent Activity</h3>
        {recent.length === 0 ? (
          <p className="muted">
            Generate or refine content to start tracking token usage.
          </p>
        ) : (
          <div className="table-scroll">
            <table className="usage-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Action</th>
                  <th>Type</th>
                  <th>Provider</th>
                  <th>In</th>
                  <th>Out</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((log) => (
                  <tr key={log.id}>
                    <td>{new Date(`${log.created_at}Z`).toLocaleString()}</td>
                    <td className="capitalize">{log.action}</td>
                    <td className="capitalize">{log.content_type || '-'}</td>
                    <td>{PROVIDER_LABELS[log.provider] || log.provider}</td>
                    <td>{log.input_tokens}</td>
                    <td>{log.output_tokens}</td>
                    <td>
                      <strong>{log.total_tokens}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default UsageDashboard;
