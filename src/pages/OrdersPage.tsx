import { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../../shared/rules';

export function OrdersPage() {
  const { user, orders, refreshOrders, navigate } = useApp();

  useEffect(() => {
    if (user) void refreshOrders();
  }, [user, refreshOrders]);

  if (!user) {
    return (
      <div className="max-w-[720px] mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#141A18]">Sign in to view order history</h1>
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

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex items-end justify-between border-b border-[#DCE2DD] pb-5">
        <div>
          <p className="text-xs text-[#66736D]">Account records</p>
          <h1 className="font-display text-3xl font-semibold text-[#141A18] mt-1">Order history</h1>
        </div>
        <p className="text-xs text-[#4D5853] tabular-nums">{orders.length} order{orders.length === 1 ? '' : 's'}</p>
      </div>

      {orders.length === 0 ? (
        <div className="py-16 text-center bg-white border border-[#DCE2DD] rounded-xl">
          <h2 className="font-display text-xl font-semibold text-[#141A18]">No orders yet</h2>
          <p className="text-sm text-[#4D5853] mt-1">Explore restaurants or chat with Genie to place your first demo order.</p>
          <button
            type="button"
            onClick={() => navigate('/restaurants')}
            className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#1B4D3E] rounded-lg cursor-pointer"
          >
            Explore restaurants
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#DCE2DD] rounded-xl divide-y divide-[#DCE2DD]">
          {orders.map((order) => (
            <div key={order.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[#66736D]">
                  {order.orderNumber} · {new Date(order.createdAt).toLocaleString()}
                </p>
                <h2 className="text-base font-semibold text-[#141A18] mt-0.5">{order.restaurantName}</h2>
                <p className="text-xs text-[#4D5853] mt-1">
                  {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                </p>
              </div>
              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <p className="text-sm font-semibold text-[#141A18] tabular-nums">{formatINR(order.grandTotal)}</p>
                <p className={`text-xs font-medium capitalize ${order.status === 'cancelled' ? 'text-[#9F2A2A]' : 'text-[#1B4D3E]'}`}>
                  {order.status.replace(/_/g, ' ')}
                </p>
                <button
                  type="button"
                  onClick={() => navigate(`/track/${order.orderNumber}`)}
                  className="text-xs font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
                >
                  Track / manage
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
