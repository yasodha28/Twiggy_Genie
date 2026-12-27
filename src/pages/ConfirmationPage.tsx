import { CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../../shared/rules';

export function ConfirmationPage() {
  const { lastConfirmedOrder, orders, navigate } = useApp();
  const order = lastConfirmedOrder || orders[0];

  if (!order) {
    return (
      <div className="max-w-[720px] mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#141A18]">No confirmed order yet</h1>
        <button
          type="button"
          onClick={() => navigate('/restaurants')}
          className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#1B4D3E] rounded-lg cursor-pointer"
        >
          Browse restaurants
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-white border border-[#DCE2DD] rounded-xl p-8 space-y-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-7 h-7 text-[#1B4D3E] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-xs text-[#66736D]">Order confirmed · Synthetic demonstration receipt</p>
            <h1 className="font-display text-3xl font-semibold text-[#141A18] mt-1">
              Order {order.orderNumber} placed
            </h1>
            <p className="text-sm text-[#4D5853] mt-1">
              {order.restaurantName} · Estimated arrival ~{order.estimatedDeliveryMin} min
            </p>
          </div>
        </div>

        <div className="border-t border-[#DCE2DD] pt-4 divide-y divide-[#ECEFEC] text-sm tabular-nums">
          {order.items.map((item) => (
            <div key={item.menuItemId} className="py-2 flex justify-between">
              <span>
                {item.quantity} × {item.name}
              </span>
              <span>{formatINR(item.lineTotal)}</span>
            </div>
          ))}
        </div>

        <div className="border-t border-[#DCE2DD] pt-4 flex justify-between text-base font-semibold text-[#141A18] tabular-nums">
          <span>Total paid (demo)</span>
          <span>{formatINR(order.grandTotal)}</span>
        </div>

        <p className="text-xs text-[#66736D]">
          Confirmation ID: <code className="font-mono">{order.confirmationId}</code> · Deliver to {order.deliveryAddress}
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(`/track/${order.orderNumber}`)}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-lg cursor-pointer"
          >
            Track order
          </button>
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="px-5 py-2.5 text-sm font-medium bg-white border border-[#DCE2DD] rounded-lg cursor-pointer"
          >
            Order history
          </button>
        </div>
      </div>
    </div>
  );
}
