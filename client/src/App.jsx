import { useEffect, useState } from 'react';
import GenerateForm from './components/GenerateForm';
import ContentDisplay from './components/ContentDisplay';
import ChatPanel from './components/ChatPanel';
import DraftList from './components/DraftList';
import TemplateLibrary from './components/TemplateLibrary';
import UsageDashboard from './components/UsageDashboard';

const API_BASE = 'http://localhost:3001/api';

function App() {
  const [activeTab, setActiveTab] = useState('generate');
  const [generatedContent, setGeneratedContent] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [lastFormData, setLastFormData] = useState(null);
  const [providers, setProviders] = useState([]);
  const [selectedProvider, setSelectedProvider] = useState('anthropic');
  const [templateDraft, setTemplateDraft] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('ai-writer-theme') === 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-theme',
      darkMode ? 'dark' : 'light'
    );
    localStorage.setItem('ai-writer-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        const response = await fetch(`${API_BASE}/health`);
        if (!response.ok) return;
        const data = await response.json();
        if (Array.isArray(data.providers)) {
          setProviders(data.providers);
        }
        if (data.defaultProvider) {
          setSelectedProvider(data.defaultProvider);
        }
      } catch {
        // Backend may not be running yet; surface errors when user submits
      }
    };
    fetchHealth();
  }, []);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  const handleGenerate = async (formData) => {
    setIsLoading(true);
    setError(null);
    setLastFormData(formData);

    try {
      const response = await fetch(`${API_BASE}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Generation failed.');
      }

      setGeneratedContent(data);
      setConversationId(data.conversationId);
    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Could not reach the backend server on http://localhost:3001. Make sure it is running.'
          : err.message
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerate = () => {
    if (!lastFormData) return;
    handleGenerate({ ...lastFormData, provider: selectedProvider });
  };

  const handleChatMessage = async (message) => {
    if (!conversationId) return null;
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId,
          message,
          provider: selectedProvider,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to refine content.');
      }

      setGeneratedContent((prev) => ({
        ...prev,
        ...data,
        contentType: prev?.contentType || lastFormData?.contentType || 'blog',
        tone: prev?.tone || lastFormData?.tone || 'casual',
        length: prev?.length || lastFormData?.length || 'medium',
        topic: prev?.topic || lastFormData?.topic || '',
      }));
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const handleContentEdit = (nextText) => {
    setGeneratedContent((prev) => (prev ? { ...prev, content: nextText } : prev));
  };

  const handleSaveDraft = async (title) => {
    if (!generatedContent) return;
    setError(null);

    try {
      const response = await fetch(`${API_BASE}/drafts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          content: generatedContent.content,
          contentType: generatedContent.contentType || 'blog',
          tone: generatedContent.tone || 'casual',
          length: generatedContent.length || 'medium',
          topic: generatedContent.topic || '',
          provider: generatedContent.provider,
          model: generatedContent.model,
          tokensUsed: generatedContent.usage?.total || 0,
          conversationId,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save draft.');
      }

      showToast('Draft saved successfully.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUseTemplate = (template) => {
    setTemplateDraft({
      topic: template.topic,
      contentType: template.contentType,
      tone: template.tone,
      length: template.length,
      nonce: Date.now(),
    });
    setActiveTab('generate');
    showToast(`Loaded template: ${template.name}`);
  };

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>AI Writing Assistant</h1>
          <p className="subtitle">
            Generate, refine, and manage blog posts, emails, and social media
            content
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary theme-toggle"
          onClick={() => setDarkMode((prev) => !prev)}
          aria-label="Toggle dark mode"
        >
          {darkMode ? 'Light Mode' : 'Dark Mode'}
        </button>
      </header>

      <nav className="tabs" aria-label="Primary">
        <button
          className={activeTab === 'generate' ? 'active' : ''}
          onClick={() => setActiveTab('generate')}
        >
          Generate
        </button>
        <button
          className={activeTab === 'templates' ? 'active' : ''}
          onClick={() => setActiveTab('templates')}
        >
          Templates
        </button>
        <button
          className={activeTab === 'drafts' ? 'active' : ''}
          onClick={() => setActiveTab('drafts')}
        >
          Saved Drafts
        </button>
        <button
          className={activeTab === 'usage' ? 'active' : ''}
          onClick={() => setActiveTab('usage')}
        >
          Usage
        </button>
      </nav>

      {toast && <div className="success-banner">{toast}</div>}

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setError(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      {activeTab === 'generate' && (
        <div className="generate-layout">
          <div className="left-panel">
            <GenerateForm
              onGenerate={handleGenerate}
              isLoading={isLoading}
              providers={providers}
              selectedProvider={selectedProvider}
              onProviderChange={setSelectedProvider}
              templateDraft={templateDraft}
              onOpenTemplates={() => setActiveTab('templates')}
            />
            {generatedContent && conversationId && (
              <ChatPanel
                key={conversationId}
                onSendMessage={handleChatMessage}
                isLoading={isLoading}
              />
            )}
          </div>
          <div className="right-panel">
            <ContentDisplay
              content={generatedContent}
              isLoading={isLoading}
              onSave={handleSaveDraft}
              onRegenerate={handleRegenerate}
              onContentChange={handleContentEdit}
            />
          </div>
        </div>
      )}

      {activeTab === 'templates' && (
        <TemplateLibrary onUseTemplate={handleUseTemplate} />
      )}

      {activeTab === 'drafts' && <DraftList />}

      {activeTab === 'usage' && <UsageDashboard />}
    </div>
  );
}

export default App;
