import { Layout } from "@/components/Layout";
import { ThemeProvider } from "@/components/ThemeProvider";
import AIAssistantPage from "@/pages/AIAssistantPage";
import DashboardPage from "@/pages/DashboardPage";
import GSTPage from "@/pages/GSTPage";
import LoginPage from "@/pages/LoginPage";
import NewVoucherPage from "@/pages/NewVoucherPage";
import ReportsPage from "@/pages/ReportsPage";
import ScannerPage from "@/pages/ScannerPage";
import TallyPage from "@/pages/TallyPage";
import UsersPage from "@/pages/UsersPage";
import VaultPage from "@/pages/VaultPage";
import VoucherDetailPage from "@/pages/VoucherDetailPage";
import VouchersPage from "@/pages/VouchersPage";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import {
  Outlet,
  RouterProvider,
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router";
// Root route
const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

// Login
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

// Protected layout wrapper
function ProtectedLayout() {
  const { isAuthenticated, isInitializing } = useInternetIdentity();
  if (!isInitializing && !isAuthenticated) {
    throw redirect({ to: "/login" });
  }
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}

const protectedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "protected",
  component: ProtectedLayout,
});

const indexRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});

const dashboardRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/dashboard",
  component: DashboardPage,
});

const vouchersRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/vouchers",
  component: VouchersPage,
});

const newVoucherRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/vouchers/new",
  component: NewVoucherPage,
});

const voucherDetailRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/vouchers/$id",
  component: VoucherDetailPage,
});

const scannerRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/scanner",
  component: ScannerPage,
});

const vaultRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/vault",
  component: VaultPage,
});

const aiAssistantRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/ai-assistant",
  component: AIAssistantPage,
});

const gstRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/gst",
  component: GSTPage,
});

const reportsRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/reports",
  component: ReportsPage,
});

const tallyRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/tally",
  component: TallyPage,
});

const usersRoute = createRoute({
  getParentRoute: () => protectedRoute,
  path: "/users",
  component: UsersPage,
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  protectedRoute.addChildren([
    indexRoute,
    dashboardRoute,
    vouchersRoute,
    newVoucherRoute,
    voucherDetailRoute,
    scannerRoute,
    vaultRoute,
    aiAssistantRoute,
    gstRoute,
    reportsRoute,
    tallyRoute,
    usersRoute,
  ]),
]);

const hashHistory = createHashHistory();

const router = createRouter({
  routeTree,
  history: hashHistory,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return (
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>
  );
}
