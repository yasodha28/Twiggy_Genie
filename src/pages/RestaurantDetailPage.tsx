import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Plus, Search, ShieldAlert } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { MenuItem, Restaurant } from '../../shared/types';
import { DIET_LABELS, formatINR } from '../../shared/rules';
import { FoodImage } from '../components/FoodImage';

export function RestaurantDetailPage({ restaurantId }: { restaurantId: string }) {
  const { user, cart, navigate, addItemToCart } = useApp();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [filteredOutCount, setFilteredOutCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getRestaurantMenu(restaurantId, { includeRestricted: showAll })
      .then((res) => {
        if (!cancelled) {
          setRestaurant(res.restaurant);
          setItems(res.items);
          setFilteredOutCount(res.filteredOutCount);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load menu.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [restaurantId, showAll, user?.diet, user?.allergens]);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(items.map((i) => i.category)))],
    [items],
  );

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (q && !`${item.name} ${item.description} ${item.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, category, search]);

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-64 bg-[#E6ECE7] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="max-w-[720px] mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold text-[#141A18]">Restaurant unavailable</h1>
        <p className="text-sm text-[#4D5853] mt-2">{error || 'Could not find that restaurant.'}</p>
        <button
          type="button"
          onClick={() => navigate('/restaurants')}
          className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-[#1B4D3E] rounded-lg cursor-pointer"
        >
          Back to discovery
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => navigate('/restaurants')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4D5853] hover:text-[#141A18] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Back to restaurants
      </button>

      {/* Detail header */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-8 border-b border-[#DCE2DD] items-stretch">
        <div className="lg:col-span-5">
          <div className="aspect-[4/3] lg:h-full rounded-xl overflow-hidden bg-[#E6ECE7]">
            <FoodImage
              src={restaurant.imageUrl}
              alt={restaurant.name}
              title={restaurant.name}
              className={`w-full h-full object-cover ${restaurant.isOpen ? '' : 'grayscale opacity-80'}`}
            />
          </div>
        </div>
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs text-[#66736D]">
            {restaurant.cuisine} · {restaurant.neighborhood}, {restaurant.city} · Synthetic demo data
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A18] mt-2">
            {restaurant.name}
          </h1>
          <p className="text-sm leading-relaxed text-[#4D5853] mt-3 max-w-[60ch]">
            {restaurant.description}
          </p>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-[#DCE2DD] pt-4 text-xs tabular-nums">
            <div>
              <p className="text-[#66736D]">Rating</p>
              <p className="font-semibold text-[#141A18] mt-0.5">{restaurant.rating.toFixed(1)} ({restaurant.reviewCount})</p>
            </div>
            <div>
              <p className="text-[#66736D]">Delivery</p>
              <p className="font-semibold text-[#141A18] mt-0.5">{restaurant.deliveryTimeMin} min</p>
            </div>
            <div>
              <p className="text-[#66736D]">Prep time</p>
              <p className="font-semibold text-[#141A18] mt-0.5">{restaurant.prepTimeMin} min</p>
            </div>
            <div>
              <p className="text-[#66736D]">Delivery fee</p>
              <p className="font-semibold text-[#141A18] mt-0.5">{formatINR(restaurant.deliveryFee)}</p>
            </div>
          </div>

          <p className="mt-4 text-xs text-[#4D5853]">
            Status:{' '}
            <span className={restaurant.isOpen ? 'text-[#1B4D3E] font-semibold' : 'text-[#9F2A2A] font-semibold'}>
              {restaurant.isOpen ? 'Open for ordering' : 'Closed — ordering blocked'}
            </span>
            {' · '}Hours {restaurant.openHours}
          </p>
        </div>
      </section>

      {!restaurant.isOpen && (
        <div role="alert" className="mt-6 p-4 rounded-lg bg-[#FBF0F0] border border-[#EBC7C7] text-sm text-[#9F2A2A] flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>
            This kitchen is currently closed. Adding items or placing orders is blocked on both the REST API and MCP server.
          </span>
        </div>
      )}

      {/* Menu toolbar */}
      <section className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE2DD]">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-[#1B4D3E] text-white'
                  : 'bg-white border border-[#DCE2DD] text-[#4D5853] hover:text-[#141A18]'
              }`}
            >
              {cat === 'all' ? 'All dishes' : cat}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <label htmlFor="menu-search" className="sr-only">
              Search menu
            </label>
            <Search className="w-3.5 h-3.5 text-[#66736D] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="menu-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#DCE2DD] rounded-md focus:outline-none focus:border-[#1B4D3E]"
            />
          </div>
          {user && (
            <label className="inline-flex items-center gap-1.5 text-xs text-[#4D5853] cursor-pointer">
              <input
                type="checkbox"
                checked={showAll}
                onChange={(e) => setShowAll(e.target.checked)}
                className="accent-[#1B4D3E]"
              />
              Show restricted ({filteredOutCount} hidden)
            </label>
          )}
        </div>
      </section>

      {/* Menu items */}
      <section className="pt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleItems.map((item) => {
          const inCart = cart.items.find((c) => c.menuItemId === item.id);
          return (
            <article
              key={item.id}
              className="bg-white border border-[#DCE2DD] rounded-xl p-5 flex items-start justify-between gap-4"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#66736D]">
                  {DIET_LABELS[item.diet]} · {item.category} · {item.spiceLevel}
                  {item.isBestseller ? ' · Bestseller' : ''}
                </p>
                <h2 className="text-base font-semibold text-[#141A18] mt-1">{item.name}</h2>
                <p className="text-xs text-[#4D5853] mt-1.5 leading-relaxed">{item.description}</p>
                <p className="text-xs text-[#66736D] mt-2 tabular-nums">
                  {item.prepTimeMin} min · {item.calories} kcal
                  {item.allergens.length > 0
                    ? ` · Allergens: ${item.allergens.join(', ').replace(/_/g, ' ')}`
                    : ' · No listed allergens'}
                </p>
              </div>
              <div className="flex flex-col items-end gap-3 shrink-0">
                <p className="text-base font-semibold text-[#141A18] tabular-nums">
                  {formatINR(item.price)}
                </p>
                <button
                  type="button"
                  disabled={!restaurant.isOpen}
                  onClick={() => void addItemToCart(item.id, 1)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1B4D3E] hover:bg-[#143B2F] disabled:bg-[#C7CEC9] disabled:text-[#5B6661] rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  {inCart ? `Add (${inCart.quantity} in cart)` : 'Add to cart'}
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
