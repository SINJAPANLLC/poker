import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { IphoneProMax } from "@/pages/IphoneProMax";
import GameHistory from "@/pages/GameHistory";
import Login from "@/pages/Login";
import Profile from "@/pages/Profile";

function Router() {
  return (
    <Switch>
      {/* Add pages below */}
      <Route path="/login" component={Login} />
      <Route path="/profile" component={Profile} />
      <Route path="/" component={IphoneProMax} />
      <Route path="/history" component={GameHistory} />
      <Route path="/game/:id" component={IphoneProMax} />
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
