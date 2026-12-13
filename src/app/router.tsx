import { createBrowserRouter, Navigate } from 'react-router';
import { ClientsPage } from '@/features/clients/ClientsPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { InsurancePage } from '@/features/insurance/InsurancePage';
import { ImportPage } from '@/features/shp-import/ImportPage';
import { AppShell } from './AppShell';
import { PATHS } from './paths';
import { MapExplorerScreen } from './screens/MapExplorerScreen';
import { ParcelScreen } from './screens/ParcelScreen';

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: PATHS.dashboard, element: <DashboardPage /> },
      { path: PATHS.clients, element: <ClientsPage /> },
      { path: PATHS.map, element: <MapExplorerScreen /> },
      { path: PATHS.import, element: <ImportPage /> },
      { path: PATHS.parcel, element: <ParcelScreen /> },
      { path: PATHS.insurance, element: <InsurancePage /> },
      { path: '*', element: <Navigate to={PATHS.dashboard} replace /> },
    ],
  },
]);
