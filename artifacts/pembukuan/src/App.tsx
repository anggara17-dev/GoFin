import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/Layout";
import NotFound from "@/pages/not-found";

import { Dashboard } from "@/pages/Dashboard";
import { Transaksi } from "@/pages/Transaksi";
import { LabaRugi } from "@/pages/LabaRugi";
import { Neraca } from "@/pages/Neraca";
import { KasBank } from "@/pages/KasBank";
import { Kategori } from "@/pages/Kategori";
import { Akun } from "@/pages/Akun";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/transaksi" component={Transaksi} />
      <Route path="/laba-rugi" component={LabaRugi} />
      <Route path="/neraca" component={Neraca} />
      <Route path="/kas" component={KasBank} />
      <Route path="/kategori" component={Kategori} />
      <Route path="/akun" component={Akun} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL?.replace(/\/$/, "") || ""}>
          <Layout>
            <Router />
          </Layout>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
