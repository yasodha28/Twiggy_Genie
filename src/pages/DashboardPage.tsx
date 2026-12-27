import { useEffect, useState } from 'react';
import { ArrowRight, MessageSquare, ShieldCheck, ShoppingBag, Wrench } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { DIET_LABELS, formatINR } from '../../shared/rules';
import type { McpToolLogEntry } from '../../shared/types';

export function DashboardPage() {
  const { user, cart, orders, navigate } = useApp();
  const [recentLogs, setRecentLogs] = useState<McpToolLogEntry[]>([]);

  useEffect(() => {
    if (!user) return;
    api
      .getMcpStatus()
      .then((res) => setRecentLogs(res.activity.slice(0, 5)))
      .catch(() => setRecentLogs([]));
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-[720px] mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#141A18]">Sign in to view your dashboard</h1>
        <p className="text-sm text-[#4D5853] mt-2">Track orders, manage dietary rules, and inspect live MCP tool activity.</p>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-lg cursor-pointer"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  const activeOrder = orders.find((o) => o.status !== 'delivered' && o.status !== 'cancelled');

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DCE2DD] pb-6">
        <div>
          <p className="text-xs text-[#66736D]">Personal Dashboard</p>
          <h1 className="font-display text-3xl font-semibold text-[#141A18] mt-1">
            Welcome back, {user.name}
          </h1>
          <p className="text-sm text-[#4D5853] mt-1.5">
            {DIET_LABELS[user.diet]} · {user.city} · Default budget {formatINR(user.budget)} ·{' '}
            {user.allergens.length > 0 ? `Allergens: ${user.allergens.join(', ').replace(/_/g, ' ')}` : 'No declared allergens'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/genie')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-lg cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
            Ask Genie
          </button>
          <button
            type="button"
            onClick={() => navigate('/restaurants')}
            className="px-4 py-2.5 text-sm font-medium bg-white border border-[#DCE2DD] hover:border-[#1B4D3E] rounded-lg cursor-pointer"
          >
            Browse kitchens
          </button>
        </div>
      </section>

      {/* Summary metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-[#DCE2DD] rounded-xl p-5">
          <p className="text-xs text-[#66736D]">Current cart</p>
          <p className="font-display text-2xl font-semibold text-[#141A18] mt-1 tabular-nums">
            {cart.itemCount} item{cart.itemCount === 1 ? '' : 's'}
          </p>
          <p className="text-xs text-[#4D5853] mt-1 tabular-nums">
            {cart.grandTotal > 0 ? `${formatINR(cart.grandTotal)} incl. tax` : 'Empty'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/cart')}
            className="mt-3 text-xs font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
          >
            Open cart
          </button>
        </div>

        <div className="bg-white border border-[#DCE2DD] rounded-xl p-5">
          <p className="text-xs text-[#66736D]">Orders placed</p>
          <p className="font-display text-2xl font-semibold text-[#141A18] mt-1 tabular-nums">
            {orders.length}
          </p>
          <p className="text-xs text-[#4D5853] mt-1">
            {activeOrder ? `Latest: ${activeOrder.orderNumber}` : 'No active deliveries'}
          </p>
          <button
            type="button"
            onClick={() => navigate(activeOrder ? `/track/${activeOrder.orderNumber}` : '/orders')}
            className="mt-3 text-xs font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
          >
            {activeOrder ? 'Track active order' : 'View order history'}
          </button>
        </div>

        <div className="bg-white border border-[#DCE2DD] rounded-xl p-5">
          <p className="text-xs text-[#66736D]">Safety profile</p>
          <p className="font-display text-2xl font-semibold text-[#141A18] mt-1">
            {DIET_LABELS[user.diet]}
          </p>
          <p className="text-xs text-[#4D5853] mt-1">
            {user.allergens.length} allergen{user.allergens.length === 1 ? '' : 's'} blocked server-side
          </p>
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="mt-3 text-xs font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
          >
            Edit preferences
          </button>
        </div>

        <div className="bg-white border border-[#DCE2DD] rounded-xl p-5">
          <p className="text-xs text-[#66736D]">MCP tool calls</p>
          <p className="font-display text-2xl font-semibold text-[#141A18] mt-1 tabular-nums">
            {recentLogs.length}
          </p>
          <p className="text-xs text-[#4D5853] mt-1">Streamable HTTP at /mcp</p>
          <button
            type="button"
            onClick={() => navigate('/mcp-status')}
            className="mt-3 text-xs font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
          >
            Inspect MCP & evals
          </button>
        </div>
      </section>

      {/* Active Workflow & Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#141A18]">Quick actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { icon: MessageSquare, title: 'Genie AI Chat', desc: 'Order in natural language via MCP', to: '/genie' },
              { icon: ShoppingBag, title: 'Food Menu Browser', desc: 'Search 240+ tagged dishes', to: '/menu' },
              { icon: ShieldCheck, title: 'Profile & Eval Token', desc: 'Update diet, allergens & budget', to: '/profile' },
              { icon: Wrench, title: 'Evaluation Suite', desc: 'Run all 28 automated checks', to: '/mcp-status' },
            ].map((item) => (
              <button
                key={item.to}
                type="button"
                onClick={() => navigate(item.to)}
                className="text-left p-4 bg-white border border-[#DCE2DD] hover:border-[#1B4D3E] rounded-xl transition-colors cursor-pointer"
              >
                <item.icon className="w-4 h-4 text-[#1B4D3E] mb-2" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#141A18]">{item.title}</p>
                <p className="text-xs text-[#4D5853] mt-0.5">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#141A18]">Recent MCP activity</h2>
            <button
              type="button"
              onClick={() => navigate('/mcp-status')}
              className="text-xs font-medium text-[#1B4D3E] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Full log <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="bg-white border border-[#DCE2DD] rounded-xl divide-y divide-[#DCE2DD]">
            {recentLogs.length === 0 ? (
              <div className="p-6 text-sm text-[#4D5853]">
                No MCP tool invocations yet. Try asking Genie to find restaurants in {user.city}.
              </div>
            ) : (
              recentLogs.map((log) => (
                <div key={log.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-mono font-medium text-[#141A18] truncate">{log.toolName}</p>
                    <p className="text-[#66736D] truncate mt-0.5">
                      {log.source} · {log.argsSummary}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className={log.status === 'ok' ? 'text-[#1B4D3E] font-medium' : log.status === 'blocked' ? 'text-[#A65213] font-medium' : 'text-[#9F2A2A] font-medium'}>
                      {log.status}
                    </p>
                    <p className="text-[#66736D]">{log.latencyMs} ms</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
