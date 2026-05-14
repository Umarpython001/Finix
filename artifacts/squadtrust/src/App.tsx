import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import MarketplacePage from "@/pages/marketplace";
import ServiceDetailPage from "@/pages/service-detail";
import VendorProfilePage from "@/pages/vendor-profile";
import StudentDashboardPage from "@/pages/student-dashboard";
import VendorDashboardPage from "@/pages/vendor-dashboard";
import VendorSetupPage from "@/pages/vendor-setup";
import NewServicePage from "@/pages/new-service";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={MarketplacePage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/service/:id" component={ServiceDetailPage} />
      <Route path="/vendor/setup" component={VendorSetupPage} />
      <Route path="/vendor/new-service" component={NewServicePage} />
      <Route path="/vendor/:id" component={VendorProfilePage} />
      <Route path="/dashboard/student" component={StudentDashboardPage} />
      <Route path="/dashboard/vendor" component={VendorDashboardPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
