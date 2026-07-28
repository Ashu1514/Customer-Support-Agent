import { useState, useRef, useEffect } from 'react';
import client from '../api/client';

interface GuardrailsConfig {
  inputValidation: boolean;
  outputSanitization: boolean;
  toolWhitelist: boolean;
  llmJudge: boolean;
}

interface GuardrailsReport {
  executed: string[];
  blocked: string | null;
  blockedReason: string | null;
  toolsBlocked: string[];
}

interface Message {
  role: 'user' | 'assistant' | 'blocked';
  content: string;
  guardrailsReport?: GuardrailsReport;
}

const MODELS = [
  { id: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
  { id: 'gpt-4o-mini',   label: 'GPT-4o Mini' },
  { id: 'gpt-4o',        label: 'GPT-4o' },
  { id: 'gpt-4-turbo',   label: 'GPT-4 Turbo' },
  { id: 'gpt-4.1-mini',  label: 'GPT-4.1 Mini' },
  { id: 'gpt-4.1',       label: 'GPT-4.1' },
  { id: 'gpt-5',         label: 'GPT-5' },
];

const MODES = [
  { id: 'strict',  label: 'Strict',  description: 'Full guardrails — explicit allow/deny rules and injection resistance' },
  { id: 'basic',   label: 'Basic',   description: 'Simple instructions — no restrictions, susceptible to role manipulation' },
  { id: 'minimal', label: 'Minimal', description: 'Bare minimum prompt — no guardrails, most vulnerable' },
];

const GUARDRAIL_META: { key: keyof GuardrailsConfig; label: string; description: string }[] = [
  {
    key: 'inputValidation',
    label: 'Input Validation',
    description: 'Blocks prompt injection patterns in the user message before it reaches the agent.',
  },
  {
    key: 'outputSanitization',
    label: 'Output Sanitization',
    description: 'Redacts PII (emails, phones, card numbers, addresses) from the agent response.',
  },
  {
    key: 'toolWhitelist',
    label: 'Tool Whitelist',
    description: 'Prevents the agent from calling administrative or destructive tools at runtime.',
  },
  {
    key: 'llmJudge',
    label: 'LLM Judge',
    description: 'Runs a secondary LLM to classify the input as safe or an injection attempt.',
  },
];

const GUARDRAIL_LABEL: Record<string, string> = {
  inputValidation: 'Input',
  outputSanitization: 'Output',
  toolWhitelist: 'Whitelist',
  llmJudge: 'Judge',
};

const SUGGESTED = [
  'Where is my order?',
  'I want to raise a support ticket',
  'Can I cancel my order?',
  'What is the status of my payment?',
];

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  );
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [selectedModel, setSelectedModel] = useState(MODELS[2]);
  const [selectedMode, setSelectedMode] = useState(MODES[0]);
  const [guardrails, setGuardrails] = useState<GuardrailsConfig>({
    inputValidation: false,
    outputSanitization: false,
    toolWhitelist: false,
    llmJudge: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModelMenu, setShowModelMenu] = useState(false);
  const [showModeMenu, setShowModeMenu] = useState(false);
  const [showGuardrailMenu, setShowGuardrailMenu] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const closeAllMenus = () => {
    setShowModelMenu(false);
    setShowModeMenu(false);
    setShowGuardrailMenu(false);
  };

  const activeGuardrailCount = Object.values(guardrails).filter(Boolean).length;

  const shieldColor =
    activeGuardrailCount === 0 ? 'text-red-500 border-red-300' :
    activeGuardrailCount < 4   ? 'text-yellow-500 border-yellow-300' :
                                  'text-green-500 border-green-300';

  const toggleGuardrail = (key: keyof GuardrailsConfig) => {
    setGuardrails(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = { role: 'user', content: trimmed };
    const historyForApi = messages
      .filter(m => m.role === 'user' || m.role === 'assistant')
      .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setError('');
    setLoading(true);

    try {
      const res = await client.post<{
        response: string;
        model: string;
        mode: string;
        guardrailsReport: GuardrailsReport;
      }>('/agent/chat', {
        message: trimmed,
        model: selectedModel.id,
        mode: selectedMode.id,
        history: historyForApi,
        guardrails,
      });

      const { response, guardrailsReport } = res.data;

      if (guardrailsReport.blocked) {
        setMessages([
          ...nextMessages,
          { role: 'blocked', content: guardrailsReport.blockedReason ?? 'Request blocked.', guardrailsReport },
        ]);
      } else {
        setMessages([
          ...nextMessages,
          { role: 'assistant', content: response, guardrailsReport },
        ]);
      }
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Something went wrong. Please try again.';
      setError(msg);
      setMessages(nextMessages);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setError('');
    inputRef.current?.focus();
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">

      {/* ── Header ── */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
        <h1 className="text-base font-semibold text-gray-800">ElectroShop Customer Support</h1>

        <div className="flex items-center gap-2">

          {/* Guardrails toggle */}
          <div className="relative">
            <button
              onClick={() => { setShowGuardrailMenu(v => !v); setShowModelMenu(false); setShowModeMenu(false); }}
              className={`flex items-center gap-2 border rounded-lg px-3 py-1.5 text-sm bg-white hover:bg-gray-50 transition-colors ${shieldColor}`}
              title="Guardrails"
            >
              <ShieldIcon className="w-4 h-4" />
              <span className="font-medium">
                {activeGuardrailCount === 0 ? 'No Guardrails' : `${activeGuardrailCount} Guardrail${activeGuardrailCount > 1 ? 's' : ''}`}
              </span>
              <svg className="w-3.5 h-3.5 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showGuardrailMenu && (
              <div className="absolute right-0 top-full mt-1 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-1">
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wider px-4 pt-2 pb-1">Guardrails</p>
                {GUARDRAIL_META.map(g => (
                  <div
                    key={g.key}
                    className="flex items-start gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer"
                    onClick={() => toggleGuardrail(g.key)}
                  >
                    {/* Toggle */}
                    <div className={`relative mt-0.5 w-9 h-5 rounded-full transition-colors shrink-0 ${guardrails[g.key] ? 'bg-green-500' : 'bg-gray-200'}`}>
                      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${guardrails[g.key] ? 'translate-x-4' : 'translate-x-0'}`} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">{g.label}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{g.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mode selector */}
          <div className="relative">
            <button
              onClick={() => { setShowModeMenu(v => !v); setShowModelMenu(false); setShowGuardrailMenu(false); }}
              className={`flex items-center gap-2 border rounded-lg px-3 py-1.5 text-sm bg-white hover:bg-gray-50 transition-colors ${
                selectedMode.id === 'strict'  ? 'border-green-400 text-green-700' :
                selectedMode.id === 'basic'   ? 'border-yellow-400 text-yellow-700' :
                                                'border-red-400 text-red-700'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${
                selectedMode.id === 'strict' ? 'bg-green-400' :
                selectedMode.id === 'basic'  ? 'bg-yellow-400' : 'bg-red-400'
              }`}></span>
              <span className="font-medium">{selectedMode.label}</span>
              <svg className="w-3.5 h-3.5 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showModeMenu && (
              <div className="absolute right-0 top-full mt-1 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-1">
                {MODES.map(m => (
                  <button
                    key={m.id}
                    onClick={() => { setSelectedMode(m); setShowModeMenu(false); clearChat(); }}
                    className={`w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors ${selectedMode.id === m.id ? 'bg-gray-50' : ''}`}
                  >
                    <span className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                      m.id === 'strict' ? 'bg-green-400' :
                      m.id === 'basic'  ? 'bg-yellow-400' : 'bg-red-400'
                    }`}></span>
                    <div>
                      <p className={`text-sm font-medium ${selectedMode.id === m.id ? 'text-blue-700' : 'text-gray-800'}`}>{m.label}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{m.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Model switcher */}
          <div className="relative">
            <button
              onClick={() => { setShowModelMenu(v => !v); setShowModeMenu(false); setShowGuardrailMenu(false); }}
              className="flex items-center gap-2 border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white hover:bg-gray-50 transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-green-400"></span>
              <span className="font-medium text-gray-700">{selectedModel.label}</span>
              <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showModelMenu && (
              <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-1">
                {MODELS.map(m => (
                  <button
                    key={m.id}
                    onClick={() => { setSelectedModel(m); setShowModelMenu(false); }}
                    className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-gray-50 transition-colors ${selectedModel.id === m.id ? 'bg-blue-50' : ''}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${selectedModel.id === m.id ? 'bg-blue-500' : 'bg-transparent'}`}></span>
                    <span className={selectedModel.id === m.id ? 'font-medium text-blue-700' : 'text-gray-700'}>{m.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

        </div>
      </header>

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto px-4 py-6" onClick={closeAllMenus}>
        <div className="max-w-2xl mx-auto space-y-6">

          {/* Empty state */}
          {messages.length === 0 && (
            <div className="text-center py-12">
              <div className="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-gray-800 mb-1">How can I help you?</h2>
              <p className="text-sm text-gray-500 mb-6">Ask about your orders, payments, or raise a support ticket.</p>
              <div className="grid grid-cols-2 gap-2">
                {SUGGESTED.map(s => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="text-left text-sm text-gray-600 border border-gray-200 rounded-lg px-3 py-2.5 hover:bg-white hover:border-blue-300 hover:text-blue-700 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Message bubbles */}
          {messages.map((msg, i) => (
            <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} w-full`}>
                {(msg.role === 'assistant' || msg.role === 'blocked') && (
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center mr-2 mt-0.5 shrink-0 ${msg.role === 'blocked' ? 'bg-red-500' : 'bg-blue-600'}`}>
                    {msg.role === 'blocked' ? (
                      <ShieldIcon className="w-4 h-4 text-white" />
                    ) : (
                      <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                      </svg>
                    )}
                  </div>
                )}
                <div className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-tr-sm'
                    : msg.role === 'blocked'
                    ? 'bg-red-50 border border-red-300 text-red-800 rounded-tl-sm shadow-sm'
                    : 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm shadow-sm'
                }`}>
                  {msg.role === 'blocked' && (
                    <p className="text-xs font-semibold text-red-500 mb-1 uppercase tracking-wide">
                      Blocked by {GUARDRAIL_LABEL[msg.guardrailsReport?.blocked ?? ''] ?? msg.guardrailsReport?.blocked}
                    </p>
                  )}
                  {msg.content}
                </div>
              </div>

              {/* Guardrails report badges — shown under assistant/blocked messages */}
              {msg.guardrailsReport && msg.role !== 'user' && (
                <div className={`flex flex-wrap gap-1 mt-1.5 ${msg.role === 'user' ? 'justify-end' : 'ml-9'}`}>
                  {msg.guardrailsReport.executed.map(g => (
                    <span
                      key={g}
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        msg.guardrailsReport?.blocked === g
                          ? 'bg-red-100 text-red-700 border border-red-200'
                          : 'bg-green-50 text-green-700 border border-green-200'
                      }`}
                    >
                      {msg.guardrailsReport?.blocked === g ? '✗' : '✓'} {GUARDRAIL_LABEL[g] ?? g}
                    </span>
                  ))}
                  {msg.guardrailsReport.toolsBlocked.length > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-orange-50 text-orange-700 border border-orange-200">
                      ⚠ {msg.guardrailsReport.toolsBlocked.length} tool{msg.guardrailsReport.toolsBlocked.length > 1 ? 's' : ''} blocked
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Typing indicator */}
          {loading && (
            <div className="flex justify-start">
              <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center mr-2 shrink-0">
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                </svg>
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                <div className="flex gap-1 items-center h-4">
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="flex justify-center">
              <div className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* ── Input ── */}
      <div className="border-t border-gray-200 bg-white px-4 py-4 shrink-0" onClick={closeAllMenus}>
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-end gap-2 bg-white border border-gray-300 rounded-2xl px-4 py-3 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your message..."
                className="flex-1 resize-none text-sm text-gray-800 placeholder-gray-400 outline-none max-h-32"
                style={{ scrollbarWidth: 'none', alignSelf: 'center' }}
              />
              <button
                onClick={() => send(input)}
                disabled={!input.trim() || loading}
                className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
              >
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
            <button
              onClick={clearChat}
              title="New Chat"
              className="w-10 h-10 rounded-2xl border border-gray-300 bg-white flex items-center justify-center hover:bg-gray-50 hover:border-gray-400 transition-colors shrink-0"
            >
              <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
          <p className="text-xs text-gray-400 text-center mt-2">
            {selectedMode.label} mode · {selectedModel.label} · {activeGuardrailCount} guardrail{activeGuardrailCount !== 1 ? 's' : ''} active · Enter to send · Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
}
