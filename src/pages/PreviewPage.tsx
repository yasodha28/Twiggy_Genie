import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { DIET_LABELS, formatINR } from '../../shared/rules';

export function PreviewPage() {
  const {
    user,
    activePreview,
    setActivePreview,
    setLastConfirmedOrder,
    refreshCart,
    refreshOrders,
    navigate,
    notify,
  } = useApp();

  const [confirmed, setConfirmed] = useState(false);
  const [confirmedHighValue, setConfirmedHighValue] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user || !activePreview) {
    return (
      <div className="max-w-[720px] mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#141A18]">No active order preview</h1>
        <p className="text-sm text-[#4D5853] mt-2">
          Add dishes to your cart and generate an order preview to receive a confirmation ID.
        </p>
        <button
          type="button"
          onClick={() => navigate('/cart')}
          className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#1B4D3E] rounded-lg cursor-pointer"
        >
          Go to cart
        </button>
      </div>
    );
  }

  const canSubmit =
    confirmed && (!activePreview.requiresHighValueConfirmation || confirmedHighValue) && !submitting;

  const handlePlaceOrder = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.placeOrder({
        confirmationId: activePreview.confirmationId,
        confirmed,
        confirmedHighValue: activePreview.requiresHighValueConfirmation ? confirmedHighValue : false,
        idempotencyKey: `web-${activePreview.confirmationId}`,
      });
      setLastConfirmedOrder(res.order);
      setActivePreview(null);
      await Promise.all([refreshCart(), refreshOrders()]);
      notify(`Order ${res.order.orderNumber} placed.`, 'success');
      navigate('/confirm');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="border-b border-[#DCE2DD] pb-5">
        <p className="text-xs text-[#66736D]">Step 2 of 2 · Explicit confirmation required</p>
        <h1 className="font-display text-3xl font-semibold text-[#141A18] mt-1">Order preview</h1>
        <p className="text-sm text-[#4D5853] mt-1">
          Confirmation ID: <code className="font-mono font-semibold text-[#141A18]">{activePreview.confirmationId}</code>
        </p>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-lg bg-[#FBF0F0] border border-[#EBC7C7] text-sm text-[#9F2A2A]">
          {error}
        </div>
      )}

      <div className="bg-white border border-[#DCE2DD] rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-b border-[#DCE2DD] pb-4">
          <div>
            <p className="text-xs text-[#66736D]">Restaurant</p>
            <p className="font-semibold text-[#141A18] mt-0.5">{activePreview.restaurantName}</p>
            <p className="text-xs text-[#4D5853]">{activePreview.restaurantCity}</p>
          </div>
          <div>
            <p className="text-xs text-[#66736D]">Delivery address</p>
            <p className="text-[#141A18] mt-0.5">{activePreview.deliveryAddress}</p>
            {activePreview.notes && <p className="text-xs text-[#66736D] mt-0.5">Note: {activePreview.notes}</p>}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#1B4D3E]">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            Diet verified ({DIET_LABELS[activePreview.dietVerified]}) · Allergens checked:{' '}
            {activePreview.allergensChecked.length ? activePreview.allergensChecked.join(', ') : 'none declared'}
          </span>
        </div>

        <div className="divide-y divide-[#ECEFEC]">
          {activePreview.items.map((item) => (
            <div key={item.menuItemId} className="py-2.5 flex justify-between text-sm tabular-nums">
              <span>
                {item.quantity} × {item.name}
              </span>
              <span className="font-medium">{formatINR(item.lineTotal)}</span>
            </div>
          ))}
        </div>

        <div className="border-t border-[#DCE2DD] pt-4 space-y-2 text-sm tabular-nums">
          <div className="flex justify-between text-[#4D5853]">
            <span>Subtotal</span>
            <span>{formatINR(activePreview.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[#4D5853]">
            <span>GST (5%)</span>
            <span>{formatINR(activePreview.taxAmount)}</span>
          </div>
          <div className="flex justify-between text-[#4D5853]">
            <span>Delivery fee</span>
            <span>{activePreview.freeDeliveryApplied ? 'Free' : formatINR(activePreview.deliveryFee)}</span>
          </div>
          <div className="flex justify-between text-base font-semibold text-[#141A18] pt-2 border-t border-[#ECEFEC]">
            <span>Final total</span>
            <span>{formatINR(activePreview.grandTotal)}</span>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <label className="flex items-start gap-2.5 text-sm text-[#141A18] cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-1 accent-[#1B4D3E]"
            />
            <span>
              I explicitly confirm placing this synthetic demonstration order for{' '}
              <strong className="tabular-nums">{formatINR(activePreview.grandTotal)}</strong> with ID{' '}
              <code className="font-mono text-xs">{activePreview.confirmationId}</code>.
            </span>
          </label>

          {activePreview.requiresHighValueConfirmation && (
            <label className="flex items-start gap-2.5 text-sm text-[#A65213] bg-[#F9EFE6] p-3.5 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={confirmedHighValue}
                onChange={(e) => setConfirmedHighValue(e.target.checked)}
                className="mt-1 accent-[#A65213]"
              />
              <span>
                High-value safeguard: This order exceeds ₹2,000. I explicitly approve the high-value total of{' '}
                <strong className="tabular-nums">{formatINR(activePreview.grandTotal)}</strong>.
              </span>
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => void handlePlaceOrder()}
            className="px-6 py-3 text-sm font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] disabled:bg-[#C7CEC9] rounded-lg cursor-pointer disabled:cursor-not-allowed"
          >
            {submitting ? 'Placing order...' : 'Confirm & Place Order'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/cart')}
            className="px-5 py-3 text-sm font-medium bg-white border border-[#DCE2DD] rounded-lg cursor-pointer"
          >
            Edit cart
          </button>
        </div>
      </div>
    </div>
  );
}
