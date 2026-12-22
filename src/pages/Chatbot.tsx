import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Send,
  Plus,
  Trash2,
  FileText,
  BookOpen,
  AlertCircle,
  Loader2,
  MessageSquareText,
} from 'lucide-react';
import { api, extractApiError } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../components/Toast.tsx';

interface ChatSession {
  id: string;
  title: string;
  language: 'en' | 'kn';
  documentId: string | null;
  updatedAt: string;
}

interface SourceRef {
  title: string;
  collection: 'agri_knowledge_multilingual' | 'farmer_uploaded_documents';
  snippet: string;
  score: number;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  language: 'en' | 'kn';
  sources?: SourceRef[];
  createdAt: string;
}

interface VaultDoc {
  id: string;
  originalName: string;
  category: string;
  extractionStatus: string;
}

const SAMPLE_PROMPTS_EN = [
  'How do I prevent Fall Armyworm in maize?',
  'What is the best NPK split schedule for irrigated paddy?',
  'How can I fix acidic soil pH below 5.5 in Malnad?',
  'Explain drip fertigation best practices for tomato.',
];

const SAMPLE_PROMPTS_KN = [
  'ರಾಗಿ ಬೆಳೆಗೆ ಉತ್ತಮ ಮಣ್ಣು ಮತ್ತು ಗೊಬ್ಬರ ನಿರ್ವಹಣೆ ಹೇಗೆ?',
  'ಟೊಮೆಟೊ ಎಲೆ ಮುರುಟು ರೋಗವನ್ನು ಹೇಗೆ ತಡೆಯುವುದು?',
  'ಹನಿ ನೀರಾವರಿ ಪದ್ಧತಿಯ ಪ್ರಯೋಜನಗಳೇನು?',
  'ಸಾವಯವ ಕೃಷಿಯಲ್ಲಿ ಜೀವಾಮೃತ ಹೇಗೆ ಉಪಯೋಗಿಸಬೇಕು?',
];

export function Chatbot() {
  const { user } = useAuth();
  const { notifyError, notifySuccess } = useToast();
  const [searchParams] = useSearchParams();

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [docs, setDocs] = useState<VaultDoc[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>(searchParams.get('doc') || '');
  const [language, setLanguage] = useState<'en' | 'kn'>(user?.preferredLanguage || 'en');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);

  const loadSessions = useCallback(async () => {
    try {
      const [sessRes, docsRes] = await Promise.all([
        api.get('/chatbot/sessions'),
        api.get('/documents'),
      ]);
      setSessions(sessRes.data.sessions || []);
      setDocs(docsRes.data.documents || []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load chat history.'));
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    const docParam = searchParams.get('doc');
    if (docParam) {
      setSelectedDocId(docParam);
    }
  }, [searchParams]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const openSession = async (sessionId: string) => {
    setError(null);
    setActiveSessionId(sessionId);
    try {
      const res = await api.get(`/chatbot/sessions/${sessionId}/messages`);
      setMessages(res.data.messages || []);
      if (res.data.session?.language) {
        setLanguage(res.data.session.language);
      }
      setSelectedDocId(res.data.session?.documentId || '');
    } catch (err) {
      setError(extractApiError(err, 'Unable to open conversation.'));
    }
  };

  const startNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setError(null);
  };

  const deleteSession = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.delete(`/chatbot/sessions/${sessionId}`);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (activeSessionId === sessionId) {
        startNewChat();
      }
      notifySuccess('Conversation removed.');
    } catch (err) {
      notifyError(extractApiError(err, 'Failed to delete conversation.'));
    }
  };

  const handleSend = async (promptOverride?: string) => {
    const question = (promptOverride ?? input).trim();
    if (!question || sending) return;

    setError(null);
    setSending(true);
    if (!promptOverride) setInput('');

    const tempId = `temp-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        id: tempId,
        role: 'user',
        content: question,
        language,
        createdAt: new Date().toISOString(),
      },
    ]);

    try {
      const res = await api.post('/chatbot/ask', {
        sessionId: activeSessionId || undefined,
        message: question,
        language,
        documentId: selectedDocId || null,
      });

      const returnedSessionId: string = res.data.sessionId;
      setActiveSessionId(returnedSessionId);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempId),
        res.data.userMessage,
        res.data.assistantMessage,
      ]);
      loadSessions();
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInput(question);
      setError(extractApiError(err, 'The AI advisor could not answer right now.'));
    } finally {
      setSending(false);
    }
  };

  const samplePrompts = language === 'kn' ? SAMPLE_PROMPTS_KN : SAMPLE_PROMPTS_EN;
  const activeDoc = docs.find((d) => d.id === selectedDocId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:h-[calc(100vh-9.5rem)] min-h-[560px]">
      {/* Left Conversation History */}
      <aside className="lg:col-span-3 bg-white border border-[#e2e8e3] rounded-xl flex flex-col overflow-hidden max-h-60 lg:max-h-none">
        <div className="p-3.5 border-b border-[#e2e8e3] flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#122017]">Conversations</span>
          <button
            type="button"
            onClick={startNewChat}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#115831] bg-[#effaf3] rounded-md hover:bg-[#d8f2e1] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {loadingSessions ? (
            <div className="p-4 text-xs text-[#526358]">Loading history…</div>
          ) : sessions.length === 0 ? (
            <div className="p-4 text-xs text-[#526358] leading-relaxed">
              Your farming Q&A sessions will appear here automatically.
            </div>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                onClick={() => openSession(s.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') openSession(s.id);
                }}
                className={`group flex items-start justify-between gap-2 px-3 py-2.5 rounded-lg text-left cursor-pointer transition-colors ${
                  activeSessionId === s.id
                    ? 'bg-[#effaf3] text-[#115831]'
                    : 'text-[#122017] hover:bg-[#f4f7f4]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">{s.title}</div>
                  <div className="text-[11px] text-[#526358] mt-0.5">
                    {s.language === 'kn' ? 'Kannada' : 'English'}
                    {s.documentId ? ' · Doc RAG' : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => deleteSession(s.id, e)}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-[#526358] hover:text-red-600 transition-opacity"
                  aria-label={`Delete conversation ${s.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Chat Panel */}
      <section className="lg:col-span-9 bg-white border border-[#e2e8e3] rounded-xl flex flex-col overflow-hidden min-h-[480px]">
        {/* Toolbar */}
        <div className="px-4 py-3 border-b border-[#e2e8e3] flex flex-wrap items-center justify-between gap-3 bg-[#fcfdfc]">
          <div className="flex items-center gap-1 p-1 bg-[#eff2ef] rounded-lg">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                language === 'en' ? 'bg-white text-[#122017] shadow-sm' : 'text-[#526358]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('kn')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                language === 'kn' ? 'bg-white text-[#122017] shadow-sm' : 'text-[#526358]'
              }`}
            >
              ಕನ್ನಡ
            </button>
          </div>

          <div className="flex items-center gap-2 min-w-0 max-w-full sm:max-w-xs w-full sm:w-auto">
            <FileText className="w-4 h-4 text-[#526358] shrink-0" />
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              aria-label="Select private document for RAG context"
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-[#d4ddd6] rounded-lg bg-white text-[#122017] focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25"
            >
              <option value="">Public knowledge base only</option>
              {docs.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  Private: {doc.originalName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active document notice */}
        {activeDoc && (
          <div className="px-4 py-2 bg-[#effaf3] border-b border-[#d8f2e1] text-xs text-[#115831] flex items-center justify-between gap-2">
            <span className="truncate">
              Grounding replies in your private document: <strong>{activeDoc.originalName}</strong>
            </span>
            <button
              type="button"
              onClick={() => setSelectedDocId('')}
              className="text-xs underline whitespace-nowrap hover:text-[#0d3a21]"
            >
              Clear
            </button>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto py-8">
              <MessageSquareText className="w-8 h-8 text-[#156f3c] mb-3" strokeWidth={1.6} />
              <h2 className="font-display text-lg font-semibold text-[#122017]">
                {language === 'kn' ? 'ಕೃಷಿಮಿತ್ರ AI ಸಲಹೆಗಾರ' : 'Ask KrishiMitra AI Advisor'}
              </h2>
              <p className="mt-1.5 text-sm text-[#526358] leading-relaxed">
                {language === 'kn'
                  ? 'ಬೆಳೆಗಳು, ಮಣ್ಣು, ಗೊಬ್ಬರ, ನೀರಾವರಿ, ಕೀಟ ಮತ್ತು ರೋಗಗಳ ಕುರಿತು ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ. ಉತ್ತರಗಳು ಕೃಷಿ ಜ್ಞಾನ ಕೋಶದಿಂದ ಆಧಾರಿತವಾಗಿರುತ್ತವೆ.'
                  : 'Ask about crops, soil pH, fertilizers, irrigation, pests, or diseases. Every answer retrieves relevant context from agricultural guides and any private document you select.'}
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full text-left">
                {samplePrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="p-3 text-xs text-[#122017] bg-[#f8faf8] border border-[#e2e8e3] rounded-lg hover:border-[#156f3c]/50 hover:bg-[#effaf3]/50 transition-colors leading-relaxed"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#156f3c] text-white'
                      : 'bg-[#f4f7f4] text-[#122017] border border-[#e2e8e3]'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
                  <details className="mt-2 max-w-[85%] text-xs text-[#526358]">
                    <summary className="cursor-pointer select-none inline-flex items-center gap-1.5 hover:text-[#115831]">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>
                        Retrieved {msg.sources.length} context{' '}
                        {msg.sources.length === 1 ? 'source' : 'sources'}
                      </span>
                    </summary>
                    <div className="mt-2 space-y-2 border-t border-[#e2e8e3] pt-2">
                      {msg.sources.map((src, i) => (
                        <div key={i} className="leading-snug">
                          <div className="font-medium text-[#122017]">
                            {src.title}{' '}
                            <span className="font-normal text-[#526358]">
                              ·{' '}
                              {src.collection === 'farmer_uploaded_documents'
                                ? 'Private Document Vault'
                                : 'Public Agri Knowledge'}
                            </span>
                          </div>
                          <p className="text-[#526358] mt-0.5">{src.snippet}</p>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-[#526358]">
              <Loader2 className="w-4 h-4 animate-spin text-[#156f3c]" />
              <span>
                {language === 'kn'
                  ? 'ಮಾಹಿತಿಯನ್ನು ಹುಡುಕಿ ಉತ್ತರ ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ…'
                  : 'Retrieving agricultural context and drafting response…'}
              </span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-3.5 border-t border-[#e2e8e3] bg-white flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              language === 'kn'
                ? 'ನಿಮ್ಮ ಕೃಷಿ ಪ್ರಶ್ನೆಯನ್ನು ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ…'
                : 'Ask about crops, soil, fertilizers, irrigation, pests, or your selected document…'
            }
            disabled={sending}
            className="flex-1 px-4 py-2.5 text-sm rounded-lg border border-[#d4ddd6] bg-white focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25 focus:border-[#156f3c]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-4 py-2.5 text-sm font-medium text-white bg-[#156f3c] rounded-lg hover:bg-[#115831] disabled:opacity-50 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </section>
    </div>
  );
}
