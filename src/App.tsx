import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { RestaurantsPage } from './pages/RestaurantsPage';
import { RestaurantDetailPage } from './pages/RestaurantDetailPage';
import { MenuPage } from './pages/MenuPage';
import { CartPage } from './pages/CartPage';
import { PreviewPage } from './pages/PreviewPage';
import { ConfirmationPage } from './pages/ConfirmationPage';
import { TrackingPage } from './pages/TrackingPage';
import { OrdersPage } from './pages/OrdersPage';
import { ProfilePage } from './pages/ProfilePage';
import { GeniePage } from './pages/GeniePage';
import { McpStatusPage } from './pages/McpStatusPage';

function Router() {
  const { path } = useApp();

  if (path === '/') return <LandingPage />;
  if (path === '/auth') return <AuthPage />;
  if (path === '/dashboard') return <DashboardPage />;
  if (path === '/restaurants') return <RestaurantsPage />;
  if (path.startsWith('/restaurants/')) {
    const id = decodeURIComponent(path.slice('/restaurants/'.length));
    return <RestaurantDetailPage restaurantId={id} />;
  }
  if (path === '/menu') return <MenuPage />;
  if (path === '/cart') return <CartPage />;
  if (path === '/preview') return <PreviewPage />;
  if (path === '/confirm') return <ConfirmationPage />;
  if (path === '/track') return <TrackingPage />;
  if (path.startsWith('/track/')) {
    const orderId = decodeURIComponent(path.slice('/track/'.length));
    return <TrackingPage initialOrderId={orderId} />;
  }
  if (path === '/orders') return <OrdersPage />;
  if (path === '/profile') return <ProfilePage />;
  if (path === '/genie') return <GeniePage />;
  if (path === '/mcp-status') return <McpStatusPage />;

  return <LandingPage />;
}

export default function App() {
  return (
    <AppProvider>
      <Layout>
        <Router />
      </Layout>
    </AppProvider>
  );
}
