import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { useAuth } from "@/hooks/use-auth";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Editor from "@/pages/editor";
import PublicPortfolio from "@/pages/public-portfolio";
import QRCodePage from "@/pages/qr-code";
import Analytics from "@/pages/analytics";
import AdminPanel from "@/pages/admin";
import CommunityFeed from "@/pages/community";
import CommunityPostPage from "@/pages/community-post";
import Settings from "@/pages/settings";
import SearchPage from "@/pages/search";
import BookmarksPage from "@/pages/bookmarks";
import NotificationsPage from "@/pages/notifications";
import DiscoverPage from "@/pages/discover";
import { SignIn, SignUp } from "@/pages/auth";
import PortfolioReview from "@/pages/portfolio-review";
import NotFound from "@/pages/not-found";

function AuthenticatedRoutes() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/editor/:id" component={Editor} />
      <Route path="/qr/:id" component={QRCodePage} />
      <Route path="/analytics/:id" component={Analytics} />
      <Route path="/admin" component={AdminPanel} />
      <Route path="/settings" component={Settings} />
      <Route path="/search" component={SearchPage} />
      <Route path="/bookmarks" component={BookmarksPage} />
      <Route path="/notifications" component={NotificationsPage} />
      <Route path="/discover" component={DiscoverPage} />
      <Route path="/community" component={CommunityFeed} />
      <Route path="/community/post/:id" component={CommunityPostPage} />
      <Route path="/p/:slug" component={PublicPortfolio} />
      <Route path="/review/:slug/:token" component={PortfolioReview} />
      <Route component={NotFound} />
    </Switch>
  );
}

function UnauthenticatedRoutes() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/signin" component={SignIn} />
      <Route path="/signup" component={SignUp} />
      <Route path="/discover" component={DiscoverPage} />
      <Route path="/community" component={CommunityFeed} />
      <Route path="/community/post/:id" component={CommunityPostPage} />
      <Route path="/p/:slug" component={PublicPortfolio} />
      <Route path="/review/:slug/:token" component={PortfolioReview} />
      <Route component={NotFound} />
    </Switch>
  );
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center animate-pulse">
            <span className="text-primary-foreground font-bold text-sm">L</span>
          </div>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return isAuthenticated ? <AuthenticatedRoutes /> : <UnauthenticatedRoutes />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
