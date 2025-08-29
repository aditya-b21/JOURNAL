
import { useAuth } from "@/hooks/useAuthPersistence";
import { AuthPage } from "@/components/AuthPage";
import { AnimatedDashboard } from "@/components/AnimatedDashboard";

const NewIndex = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-trading-bg via-slate-900 to-trading-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-trading-accent/30 border-t-trading-accent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg text-muted-foreground animate-pulse">Initializing your trading journal...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return <AnimatedDashboard />;
};

export default NewIndex;
