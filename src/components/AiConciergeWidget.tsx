import React, { useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
}

export const AiConciergeWidget: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: 'Hello! Ask me about DesireBoxx categories, 2.9% vs 5.4% commissions, seller onboarding, or finding digital templates.',
    },
  ]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = input.trim();
    if (!msg || loading) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: msg }]);
    setLoading(true);
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: data.reply || data.error || 'Unable to respond right now.' },
      ]);
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', text: 'Connection error. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed bottom-4 right-4 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open DesireBoxx AI Concierge"
          className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl shadow-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-transform hover:scale-105"
          style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Assistant</span>
        </button>
      ) : (
        <div
          className="w-80 sm:w-96 rounded-2xl border shadow-2xl overflow-hidden flex flex-col"
          style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)', maxHeight: '460px' }}
          role="dialog"
          aria-label="DesireBoxx Marketplace Assistant"
        >
          <div
            className="px-4 py-3 border-b flex items-center justify-between"
            style={{ backgroundColor: 'var(--dbx-surface-alt)', borderColor: 'var(--dbx-border)' }}
          >
            <span className="font-display text-sm font-bold" style={{ color: 'var(--dbx-text)' }}>
              DesireBoxx Assistant
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="p-1 rounded cursor-pointer"
              style={{ color: 'var(--dbx-text-muted)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3 overflow-y-auto flex-1 text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`p-3 rounded-xl leading-relaxed ${m.role === 'user' ? 'ml-8' : 'mr-8'}`}
                style={
                  m.role === 'user'
                    ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }
                    : { backgroundColor: 'var(--dbx-surface-alt)', color: 'var(--dbx-text)' }
                }
              >
                {m.text}
              </div>
            ))}
            {loading && (
              <p className="text-xs" style={{ color: 'var(--dbx-text-muted)' }}>
                Thinking...
              </p>
            )}
          </div>

          <form
            onSubmit={handleSend}
            className="p-3 border-t flex items-center gap-2"
            style={{ borderColor: 'var(--dbx-border)' }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about commissions, templates..."
              className="flex-1 px-3 py-2 rounded-lg border text-xs bg-transparent"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            />
            <button
              type="submit"
              disabled={loading}
              aria-label="Send message"
              className="p-2 rounded-lg cursor-pointer"
              style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
