
import { useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { DashboardContent } from "@/components/DashboardContent";
import { TradesPage } from "@/components/TradesPage";
import { StrategiesPage } from "@/components/StrategiesPage";
import { BrokerConnectionsPage } from "@/components/BrokerConnectionsPage";

export type ActivePage = 'dashboard' | 'trades' | 'strategies' | 'rules' | 'mistakes' | 'reports' | 'challenge' | 'calendar' | 'ai-summarizer' | 'tools' | 'tutorials' | 'broker-connections';

export const TradingDashboard = () => {
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');

  const renderContent = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardContent />;
      case 'trades':
        return <TradesPage />;
      case 'strategies':
        return <StrategiesPage />;
      case 'broker-connections':
        return <BrokerConnectionsPage />;
      case 'rules':
        return (
          <div className="p-6">
            <h1 className="text-2xl font-bold mb-4">Trading Rules</h1>
            <p className="text-muted-foreground">Define and track your trading rules. Coming soon...</p>
          </div>
        );
      case 'mistakes':
        return (
          <div className="p-6">
            <h1 className="text-2xl font-bold mb-4">Trading Mistakes</h1>
            <p className="text-muted-foreground">Track and learn from your trading mistakes. Coming soon...</p>
          </div>
        );
      case 'reports':
        return (
          <div className="p-6">
            <h1 className="text-2xl font-bold mb-4">Reports</h1>
            <p className="text-muted-foreground">Detailed trading reports and analytics. Coming soon...</p>
          </div>
        );
      case 'challenge':
        return (
          <div className="p-6">
            <h1 className="text-2xl font-bold mb-4">Trading Challenge</h1>
            <p className="text-muted-foreground">Participate in trading challenges. Coming soon...</p>
          </div>
        );
      case 'calendar':
        return (
          <div className="p-6">
            <h1 className="text-2xl font-bold mb-4">Trading Calendar</h1>
            <p className="text-muted-foreground">Track important trading dates and events. Coming soon...</p>
          </div>
        );
      case 'ai-summarizer':
        return (
          <div className="p-6">
            <h1 className="text-2xl font-bold mb-4">AI Summarizer</h1>
            <p className="text-muted-foreground">AI-powered trading insights and summaries. Coming soon...</p>
          </div>
        );
      case 'tools':
        return (
          <div className="p-6">
            <h1 className="text-2xl font-bold mb-4">Trading Tools</h1>
            <p className="text-muted-foreground">Useful trading tools and calculators. Coming soon...</p>
          </div>
        );
      case 'tutorials':
        return (
          <div className="p-6">
            <h1 className="text-2xl font-bold mb-4">Tutorials</h1>
            <p className="text-muted-foreground">Learn trading strategies and platform features. Coming soon...</p>
          </div>
        );
      default:
        return <DashboardContent />;
    }
  };

  return (
    <div className="min-h-screen bg-trading-bg flex">
      <Sidebar activePage={activePage} onPageChange={setActivePage} />
      <main className="flex-1 ml-64">
        {renderContent()}
      </main>
    </div>
  );
};
