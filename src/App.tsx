import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { MotionConfig, motion } from "motion/react";
import { ROUTE_ENTER_TRANSITION } from "@/lib/motion";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Landing from "./pages/Landing";
import AuthPage from "./pages/AuthPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import RoomsPage from "./pages/RoomsPage";
import ChatRoom from "./pages/ChatRoom";
import CommunityPage from "./pages/CommunityPage";
import DiscoverPage from "./pages/DiscoverPage";
import ProfilePage from "./pages/ProfilePage";
import PublicProfilePage from "./pages/PublicProfilePage";
import NotificationsPage from "./pages/NotificationsPage";
import BotPage from "./pages/BotPage";
import DMPage from "./pages/DMPage";
import LegalPage from "./pages/LegalPage";
import AboutPage from "./pages/AboutPage";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";

const queryClient = new QueryClient();

function AuthRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/rooms" replace />;
  return <>{children}</>;
}

export function AppRoutes() {
  const location = useLocation();

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={ROUTE_ENTER_TRANSITION}
        className="min-h-screen"
      >
        <Routes location={location}>
      <Route path="/" element={<Landing />} />
      <Route path="/index" element={<Navigate to="/" replace />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/vision" element={<AboutPage />} />
      <Route path="/terms" element={<LegalPage doc="terms" />} />
      <Route path="/privacy" element={<LegalPage doc="privacy" />} />
      <Route
        path="/login"
        element={
          <AuthRoute>
            <AuthPage mode="login" />
          </AuthRoute>
        }
      />
      <Route
        path="/signup"
        element={
          <AuthRoute>
            <AuthPage mode="signup" />
          </AuthRoute>
        }
      />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Publicly browsable spaces (sign in required to post/reply) */}
      <Route path="/rooms" element={<RoomsPage />} />
      <Route path="/rooms/:roomId" element={<ChatRoom />} />
      <Route path="/community" element={<CommunityPage />} />
      <Route path="/discover" element={<DiscoverPage />} />
      <Route path="/profile/:username" element={<PublicProfilePage />} />
      <Route path="/bot" element={<BotPage />} />

      {/* Personal account routes */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <NotificationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/messages"
        element={
          <ProtectedRoute>
            <DMPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/messages/:username"
        element={
          <ProtectedRoute>
            <DMPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<NotFound />} />
        </Routes>
      </motion.div>
    </MotionConfig>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
