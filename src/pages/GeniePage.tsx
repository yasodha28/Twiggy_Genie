import React, { useEffect, useRef, useState } from 'react';
import { Send, Trash2, Wrench } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { GenieMessage } from '../../shared/types';
import { DIET_LABELS, formatINR } from '../../shared/rules';

const STARTER_PROMPTS = [
  'Find vegetarian restaurants in Coimbatore under ₹500',
  'Show the menu',
  'Add two vegetarian meals',
  'Show my cart',
  'Preview my order',
  'Track my order',
];

export function GeniePage() {
  const { user, refreshCart, refreshOrders, navigate, notify } = useApp();
  const [messages, setMessages] = useState<GenieMessage[]>([]);
  const [status, setStatus] = useState<{ liveGeminiConfigured: boolean; model: string; mode: string }>({
    liveGeminiConfigured: false,
    model: 'gemini-helium',
    mode: 'deterministic_demo',
  });
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    api
      .getGenieHistory()
      .then((res) => {
        setMessages(res.messages);
        setStatus(res.status);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  if (!user) {
    return (
      <div className="max-w-[760px] mx-auto px-4 py-16 text-center">
        <p className="text-xs text-[#66736D]">Conversational MCP Ordering</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A18] mt-2">
          Sign in to talk to Genie
        </h1>
        <p className="text-sm text-[#4D5853] mt-3 max-w-[50ch] mx-auto">
          Genie connects to the authenticated Streamable HTTP MCP server so every search, menu check,
          cart update, order preview, and cancellation respects your personal dietary and allergen profile.
        </p>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-lg cursor-pointer"
        >
          Sign in or try demo account
        </button>
      </div>
    );
  }

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setInput('');
    try {
      const res = await api.chatGenie(trimmed);
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
      setStatus(res.status);
      await Promise.all([refreshCart(), refreshOrders()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Genie could not respond.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleClear = async () => {
    await api.clearGenieHistory();
    setMessages([]);
    notify('Conversation cleared.', 'info');
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col min-h-[calc(100vh-140px)]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#DCE2DD]">
        <div>
          <p className="text-xs text-[#66736D]">
            {status.liveGeminiConfigured
              ? `Live Gemini AI (${status.model}) · Real MCP Streamable HTTP client`
              : 'Deterministic demo mode (server Gemini key unset) · Real MCP Streamable HTTP client'}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#141A18] mt-1">
            Genie assistant
          </h1>
          <p className="text-xs text-[#4D5853] mt-1">
            Active guardrails: {DIET_LABELS[user.diet]} · {user.city} · Budget {formatINR(user.budget)} ·{' '}
            {user.allergens.length ? `Allergens: ${user.allergens.join(', ')}` : 'No declared allergens'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/mcp-status')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#DCE2DD] rounded-lg cursor-pointer hover:border-[#1B4D3E]"
          >
            <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
            MCP logs
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => void handleClear()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#9F2A2A] bg-white border border-[#DCE2DD] rounded-lg cursor-pointer hover:border-[#9F2A2A]"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Mode transparency notice */}
      {!status.liveGeminiConfigured && (
        <div className="mt-4 px-4 py-2.5 rounded-lg bg-[#F9EFE6] text-xs text-[#7D3C0C]">
          Transparency notice: Running in <strong>deterministic demo mode</strong> because{' '}
          <code className="font-mono">GEMINI_API_KEY</code> is not configured on the server. Responses are
          clearly marked as deterministic, and every action still invokes the genuine{' '}
          <code className="font-mono">/mcp</code> Streamable HTTP server tools.
        </div>
      )}

      {/* Starter prompts */}
      <div className="mt-4 flex flex-wrap gap-2">
        {STARTER_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            disabled={sending}
            onClick={() => void sendMessage(p)}
            className="px-3 py-1.5 text-xs font-medium bg-white border border-[#DCE2DD] hover:border-[#1B4D3E] rounded-md text-[#141A18] cursor-pointer transition-colors disabled:opacity-50"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Transcript */}
      <div className="flex-1 mt-6 space-y-5 pb-6">
        {messages.length === 0 && (
          <div className="bg-white border border-[#DCE2DD] rounded-xl p-8 text-center">
            <h2 className="font-display text-xl font-semibold text-[#141A18]">
              Start an ordering conversation
            </h2>
            <p className="text-sm text-[#4D5853] mt-1.5 max-w-[52ch] mx-auto">
              Ask Genie to search kitchens, check menus, add items, preview your total, confirm an order,
              track status, or cancel — every step uses authenticated MCP tools.
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] sm:max-w-[78%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#1B4D3E] text-white'
                  : 'bg-white border border-[#DCE2DD] text-[#141A18]'
              }`}
            >
              {msg.role === 'assistant' && msg.mode && (
                <p className="text-[11px] font-medium text-[#66736D] mb-1.5">
                  {msg.mode === 'gemini_live'
                    ? `Gemini Live · ${msg.model}`
                    : 'Deterministic Demo Mode · Real MCP Calls'}
                </p>
              )}
              <div className="whitespace-pre-wrap">{msg.content.replace(/\*\*/g, '')}</div>

              {/* Structured restaurants */}
              {msg.structuredRestaurants && msg.structuredRestaurants.length > 0 && (
                <div className="mt-3 pt-3 border-t border-[#ECEFEC] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {msg.structuredRestaurants.slice(0, 6).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => navigate(`/restaurants/${r.id}`)}
                      className="text-left p-2.5 rounded-lg bg-[#F7F8F5] hover:bg-[#EFF2EE] transition-colors cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-[#141A18]">{r.name}</p>
                      <p className="text-[11px] text-[#4D5853] mt-0.5 tabular-nums">
                        {r.cuisine} · {r.rating.toFixed(1)} · {formatINR(r.avgPriceForTwo)} for 2
                      </p>
                    </button>
                  ))}
                </div>
              )}

              {/* Structured menu */}
              {msg.structuredMenu && msg.structuredMenu.items.length > 0 && (
                <div className="mt-3 pt-3 border-t border-[#ECEFEC] space-y-2">
                  <p className="text-xs font-semibold text-[#141A18]">
                    {msg.structuredMenu.restaurant.name} menu (safe for {DIET_LABELS[user.diet]})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {msg.structuredMenu.items.slice(0, 6).map((item) => (
                      <div key={item.id} className="p-2.5 rounded-lg bg-[#F7F8F5] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#141A18] truncate">{item.name}</p>
                          <p className="text-[11px] text-[#66736D] tabular-nums">{formatINR(item.price)} · {item.diet}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void sendMessage(`Add 1 ${item.name}`)}
                          className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#1B4D3E] rounded cursor-pointer shrink-0"
                        >
                          Add
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Structured order preview with explicit confirmation action */}
              {msg.structuredPreview && (
                <div className="mt-3 pt-3 border-t border-[#ECEFEC] bg-[#F7F8F5] rounded-lg p-3 space-y-2 text-xs">
                  <div className="flex justify-between font-semibold text-[#141A18]">
                    <span>Preview · {msg.structuredPreview.confirmationId}</span>
                    <span className="tabular-nums">{formatINR(msg.structuredPreview.grandTotal)}</span>
                  </div>
                  <p className="text-[#4D5853]">
                    {msg.structuredPreview.restaurantName} · {msg.structuredPreview.items.length} item(s) ·{' '}
                    Deliver to {msg.structuredPreview.deliveryAddress}
                  </p>
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() =>
                      void sendMessage(
                        msg.structuredPreview!.requiresHighValueConfirmation
                          ? `Confirm high-value order ${msg.structuredPreview!.confirmationId}`
                          : `Confirm my order ${msg.structuredPreview!.confirmationId}`,
                      )
                    }
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-md cursor-pointer"
                  >
                    {msg.structuredPreview.requiresHighValueConfirmation
                      ? `Explicitly approve high-value order (${formatINR(msg.structuredPreview.grandTotal)})`
                      : `Confirm & place order (${msg.structuredPreview.confirmationId})`}
                  </button>
                </div>
              )}

              {/* Structured order card */}
              {msg.structuredOrder && (
                <div className="mt-3 pt-3 border-t border-[#ECEFEC] bg-[#F7F8F5] rounded-lg p-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#141A18]">
                      Order {msg.structuredOrder.orderNumber} · {msg.structuredOrder.status.replace(/_/g, ' ')}
                    </p>
                    <p className="text-[#4D5853] tabular-nums">
                      {msg.structuredOrder.restaurantName} · {formatINR(msg.structuredOrder.grandTotal)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/track/${msg.structuredOrder!.orderNumber}`)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#1B4D3E] border border-[#1B4D3E] rounded-md cursor-pointer shrink-0"
                  >
                    Track
                  </button>
                </div>
              )}

              {/* MCP Tool Call Traces */}
              {msg.toolTraces && msg.toolTraces.length > 0 && (
                <details className="mt-3 pt-2.5 border-t border-[#ECEFEC] text-xs">
                  <summary className="cursor-pointer font-medium text-[#4D5853] hover:text-[#141A18]">
                    MCP tool calls ({msg.toolTraces.length})
                  </summary>
                  <div className="mt-2 space-y-1.5">
                    {msg.toolTraces.map((trace, i) => (
                      <div key={`${trace.toolName}-${i}`} className="p-2 rounded bg-[#EFF2EE] font-mono text-[11px]">
                        <p className="text-[#141A18]">
                          {trace.toolName} · {trace.status} · {trace.latencyMs}ms
                        </p>
                        <p className="text-[#4D5853] break-all mt-0.5">{JSON.stringify(trace.args)}</p>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="text-xs text-[#66736D] italic">Genie is calling MCP tools...</div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input composer */}
      <form onSubmit={handleSubmit} className="sticky bottom-0 bg-[#F7F8F5] pt-3 pb-4 border-t border-[#DCE2DD] flex gap-2.5">
        <label htmlFor="genie-input" className="sr-only">
          Message Genie
        </label>
        <input
          id="genie-input"
          type="text"
          value={input}
          disabled={sending}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Genie: Find vegetarian restaurants in Coimbatore under ₹500..."
          className="flex-1 px-4 py-3 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] disabled:bg-[#C7CEC9] rounded-lg cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          Send
        </button>
      </form>
    </div>
  );
}
