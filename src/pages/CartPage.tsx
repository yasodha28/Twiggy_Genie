import { useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import { FREE_DELIVERY_THRESHOLD, formatINR } from '../../shared/rules';

export function CartPage() {
  const { user, cart, refreshCart, navigate, notify, setActivePreview } = useApp();
  const [address, setAddress] = useState(user?.deliveryAddress || '');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user) {
    return (
      <div className="max-w-[720px] mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#141A18]">Sign in to manage your cart</h1>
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

  const updateQty = async (menuItemId: string, qty: number) => {
    setBusy(true);
    try {
      await api.updateCartItem(menuItemId, qty);
      await refreshCart();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update quantity.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (menuItemId: string) => {
    setBusy(true);
    try {
      await api.removeCartItem(menuItemId);
      await refreshCart();
      notify('Removed item from cart.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to remove item.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const clearAll = async () => {
    setBusy(true);
    try {
      await api.clearCart();
      await refreshCart();
      notify('Cart cleared.', 'info');
    } finally {
      setBusy(false);
    }
  };

  const handlePreview = async () => {
    setBusy(true);
    try {
      const res = await api.previewOrder({
        deliveryAddress: address.trim() || user.deliveryAddress,
        notes: notes.trim(),
      });
      setActivePreview(res.preview);
      navigate('/preview');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create order preview.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-end justify-between gap-4 pb-6 border-b border-[#DCE2DD]">
        <div>
          <p className="text-xs text-[#66736D]">Shopping cart</p>
          <h1 className="font-display text-3xl font-semibold text-[#141A18] mt-1">Your order bag</h1>
        </div>
        {cart.items.length > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void clearAll()}
            className="text-xs font-medium text-[#9F2A2A] hover:underline cursor-pointer"
          >
            Clear cart
          </button>
        )}
      </div>

      {cart.items.length === 0 ? (
        <div className="py-16 text-center bg-white border border-[#DCE2DD] rounded-xl mt-8">
          <h2 className="font-display text-xl font-semibold text-[#141A18]">Your cart is empty</h2>
          <p className="text-sm text-[#4D5853] mt-1">Browse restaurants or ask Genie to add dishes for you.</p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/restaurants')}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-[#1B4D3E] rounded-lg cursor-pointer"
            >
              Explore restaurants
            </button>
            <button
              type="button"
              onClick={() => navigate('/genie')}
              className="px-4 py-2.5 text-sm font-medium bg-white border border-[#DCE2DD] rounded-lg cursor-pointer"
            >
              Ask Genie
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-sm text-[#4D5853]">
              Ordering from <span className="font-semibold text-[#141A18]">{cart.restaurantName}</span>
            </p>
            <div className="bg-white border border-[#DCE2DD] rounded-xl divide-y divide-[#DCE2DD]">
              {cart.items.map((item) => (
                <div key={item.menuItemId} className="p-5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#141A18]">{item.name}</p>
                    <p className="text-xs text-[#66736D] mt-0.5 tabular-nums">
                      {formatINR(item.unitPrice)} each · {item.diet}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="inline-flex items-center border border-[#DCE2DD] rounded-lg bg-[#F7F8F5]">
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() => void updateQty(item.menuItemId, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-white rounded-l-lg cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={`Increase quantity of ${item.name}`}
                        onClick={() => void updateQty(item.menuItemId, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-white rounded-r-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="w-16 text-right text-sm font-semibold tabular-nums">
                      {formatINR(item.lineTotal)}
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      aria-label={`Remove ${item.name}`}
                      onClick={() => void removeItem(item.menuItemId)}
                      className="text-[#66736D] hover:text-[#9F2A2A] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#DCE2DD] rounded-xl p-5 space-y-3">
              <div>
                <label htmlFor="cart-address" className="block text-xs font-medium text-[#141A18] mb-1">
                  Delivery address
                </label>
                <input
                  id="cart-address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
              <div>
                <label htmlFor="cart-notes" className="block text-xs font-medium text-[#141A18] mb-1">
                  Delivery or kitchen instructions (optional)
                </label>
                <input
                  id="cart-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Mild spice, leave at security desk"
                  className="w-full px-3.5 py-2 text-sm border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
            </div>
          </div>

          <aside className="lg:col-span-5 bg-white border border-[#DCE2DD] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#141A18]">Bill breakdown</h2>
            <div className="space-y-2.5 text-sm tabular-nums border-b border-[#DCE2DD] pb-4">
              <div className="flex justify-between">
                <span className="text-[#4D5853]">Subtotal</span>
                <span>{formatINR(cart.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4D5853]">GST (5%)</span>
                <span>{formatINR(cart.taxAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4D5853]">Delivery fee</span>
                <span>{cart.freeDeliveryApplied ? 'Free' : formatINR(cart.deliveryFee)}</span>
              </div>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#141A18] tabular-nums">
              <span>Final total</span>
              <span>{formatINR(cart.grandTotal)}</span>
            </div>
            {!cart.freeDeliveryApplied && (
              <p className="text-xs text-[#66736D]">
                Add {formatINR(Math.max(0, FREE_DELIVERY_THRESHOLD - cart.subtotal))} more for free delivery.
              </p>
            )}
            {cart.requiresHighValueConfirmation && (
              <p className="text-xs text-[#A65213] bg-[#F9EFE6] p-3 rounded-lg">
                Orders above ₹2,000 require an extra explicit confirmation step during order preview.
              </p>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => void handlePreview()}
              className="w-full py-3 text-sm font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              Preview order
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
