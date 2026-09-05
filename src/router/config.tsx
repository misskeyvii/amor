import { type RouteObject } from 'react-router-dom';
import AppLayout from '@/components/feature/AppLayout';
import LoginPage from '@/pages/login/page';
import DashboardPage from '@/pages/home/page';
import SalesPage from '@/pages/sales/page';
import GasDeliveryPage from '@/pages/gas-delivery/page';
import InventoryPage from '@/pages/inventory/page';
import ProductsPage from '@/pages/products/page';
import EmptyCylindersPage from '@/pages/empty-cylinders/page';
import RefillHistoryPage from '@/pages/refill-history/page';
import SellPage from '@/pages/sell/page';
import UsersPage from '@/pages/users/page';
import DebtsPage from '@/pages/debts/page';
import MyDebtsPage from '@/pages/my-debt/page';
import NotFound from '@/pages/NotFound';

const routes: RouteObject[] = [
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'sell', element: <SellPage /> },
      { path: 'sales', element: <SalesPage /> },
      { path: 'gas-delivery', element: <GasDeliveryPage /> },
      { path: 'inventory', element: <InventoryPage /> },
      { path: 'empty-cylinders', element: <EmptyCylindersPage /> },
      { path: 'refill-history', element: <RefillHistoryPage /> },
      { path: 'products', element: <ProductsPage /> },
      { path: 'users', element: <UsersPage /> },
      { path: 'debts', element: <DebtsPage /> },
      { path: 'my-debt', element: <MyDebtsPage /> },
    ],
  },
  {
    path: '*',
    element: <NotFound />,
  },
];

export default routes;