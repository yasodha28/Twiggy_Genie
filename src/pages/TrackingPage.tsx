import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { OrderRecord, OrderStatus } from '../../shared/types';
import { canCancelOrder, formatINR } from '../../shared/rules';

const STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'confirmed', label: 'Confirmed' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'out_for_delivery', label: 'Out for delivery' },
  { status: 'delivered', label: 'Delivered' },
];

export function TrackingPage({ initialOrderId }: { initialOrderId?: string }) {
  const { user, orders, refreshOrders, navigate, notify } = useApp();
  const [lookup, setLookup] = useState(initialOrderId || orders[0]?.orderNumber || '');
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState('Changed dining plans');

  const fetchOrder = async (id: string) => {
    if (!id.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.trackOrder(id.trim());
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Order not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    const target = initialOrderId || orders[0]?.orderNumber;
    if (target) {
      setLookup(target);
      void fetchOrder(target);
    }
  }, [initialOrderId, user]);

  if (!user) {
    return (
      <div className="max-w-[720px] mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#141A18]">Sign in to track orders</h1>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#1B4D3E] rounded-lg cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchOrder(lookup);
  };

  const handleCancel = async () => {
    if (!order) return;
    try {
      const res = await api.cancelOrder(order.id, reason);
      setOrder(res.order);
      await refreshOrders();
      notify(`Order ${res.order.orderNumber} cancelled.`, 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Cannot cancel order.', 'error');
    }
  };

  const handleAdvance = async (status: OrderStatus) => {
    if (!order) return;
    try {
      const res = await api.advanceOrder(order.id, status);
      setOrder(res.order);
      await refreshOrders();
      notify(`Status updated to ${status.replace(/_/g, ' ')}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update status.', 'error');
    }
  };

  const currentStepIdx = order
    ? STEPS.findIndex((s) => s.status === order.status)
    : -1;

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="border-b border-[#DCE2DD] pb-5">
        <p className="text-xs text-[#66736D]">Live status & cancellation</p>
        <h1 className="font-display text-3xl font-semibold text-[#141A18] mt-1">Track order</h1>
      </div>

      <form onSubmit={handleLookup} className="flex flex-wrap gap-3">
        <label htmlFor="track-order-input" className="sr-only">
          Order number
        </label>
        <input
          id="track-order-input"
          type="text"
          value={lookup}
          onChange={(e) => setLookup(e.target.value)}
          placeholder="Enter order number (e.g. TG-123456)"
          className="flex-1 min-w-[220px] px-3.5 py-2.5 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-lg cursor-pointer"
        >
          {loading ? 'Checking...' : 'Track'}
        </button>
      </form>

      {error && (
        <div role="alert" className="p-4 rounded-lg bg-[#FBF0F0] border border-[#EBC7C7] text-sm text-[#9F2A2A]">
          {error}
        </div>
      )}

      {order && (
        <div className="bg-white border border-[#DCE2DD] rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DCE2DD] pb-4">
            <div>
              <p className="font-mono text-xs text-[#66736D]">{order.orderNumber} · {order.confirmationId}</p>
              <h2 className="font-display text-2xl font-semibold text-[#141A18] mt-1">
                {order.restaurantName}
              </h2>
              <p className="text-xs text-[#4D5853] mt-1">
                {order.deliveryAddress} · ETA ~{order.estimatedDeliveryMin} min
              </p>
            </div>
            <div className="text-right tabular-nums">
              <p className={`text-sm font-semibold capitalize ${order.status === 'cancelled' ? 'text-[#9F2A2A]' : 'text-[#1B4D3E]'}`}>
                {order.status.replace(/_/g, ' ')}
              </p>
              <p className="text-sm text-[#141A18] mt-0.5">{formatINR(order.grandTotal)}</p>
            </div>
          </div>

          {order.status !== 'cancelled' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {STEPS.map((step, idx) => (
                <div
                  key={step.status}
                  className={`p-3 rounded-lg border text-xs ${
                    idx <= currentStepIdx
                      ? 'border-[#1B4D3E] bg-[#EFF4F1] text-[#141A18] font-semibold'
                      : 'border-[#DCE2DD] text-[#66736D]'
                  }`}
                >
                  {idx + 1}. {step.label}
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#141A18]">Timeline</h3>
            <div className="divide-y divide-[#ECEFEC]">
              {order.timeline.map((evt, i) => (
                <div key={`${evt.status}-${i}`} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                  <div>
                    <p className="font-medium text-[#141A18]">{evt.label}</p>
                    <p className="text-[#4D5853]">{evt.detail}</p>
                  </div>
                  <span className="text-[#66736D] font-mono tabular-nums">
                    {new Date(evt.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Demo status controls + cancellation */}
          <div className="border-t border-[#DCE2DD] pt-4 space-y-4">
            {order.status !== 'cancelled' && order.status !== 'delivered' && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[#66736D]">Simulate status progression:</span>
                {order.status === 'confirmed' && (
                  <button
                    type="button"
                    onClick={() => void handleAdvance('preparing')}
                    className="px-3 py-1.5 bg-[#EFF2EE] hover:bg-[#DCE2DD] rounded-md font-medium cursor-pointer"
                  >
                    Mark Preparing
                  </button>
                )}
                {(order.status === 'confirmed' || order.status === 'preparing') && (
                  <button
                    type="button"
                    onClick={() => void handleAdvance('out_for_delivery')}
                    className="px-3 py-1.5 bg-[#EFF2EE] hover:bg-[#DCE2DD] rounded-md font-medium cursor-pointer"
                  >
                    Mark Out for Delivery
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleAdvance('delivered')}
                  className="px-3 py-1.5 bg-[#EFF2EE] hover:bg-[#DCE2DD] rounded-md font-medium cursor-pointer"
                >
                  Mark Delivered
                </button>
              </div>
            )}

            {canCancelOrder(order.status) && (
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  aria-label="Cancellation reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="flex-1 min-w-[200px] px-3 py-2 text-xs border border-[#DCE2DD] rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => void handleCancel()}
                  className="px-4 py-2 text-xs font-semibold text-[#9F2A2A] bg-[#FBF0F0] border border-[#EBC7C7] hover:bg-[#F5DADA] rounded-lg cursor-pointer"
                >
                  Cancel order
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
