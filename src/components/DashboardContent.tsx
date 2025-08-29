
import { useEffect, useState } from "react";
import { MarketTicker } from "@/components/MarketTicker";
import { MetricsGrid } from "@/components/MetricsGrid";
import { PerformanceChart } from "@/components/PerformanceChart";
import { ConfidenceIndex } from "@/components/ConfidenceIndex";
import { TopTrades } from "@/components/TopTrades";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export const DashboardContent = () => {
  const [stats, setStats] = useState({
    totalTrades: 0,
    winningTrades: 0,
    losingTrades: 0,
    totalPnL: 0,
    highestPnL: 0
  });
  const { user } = useAuth();

  useEffect(() => {
    const fetchStats = async () => {
      if (!user) return;

      try {
        const { data: trades, error } = await supabase
          .from('trades')
          .select('pnl, trade_status')
          .eq('user_id', user.id);

        if (error) {
          console.error('Error fetching stats:', error);
          return;
        }

        if (trades) {
          const totalTrades = trades.length;
          const closedTrades = trades.filter(t => t.trade_status === 'CLOSED');
          const winningTrades = closedTrades.filter(t => t.pnl && t.pnl > 0).length;
          const losingTrades = closedTrades.filter(t => t.pnl && t.pnl < 0).length;
          const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
          const highestPnL = Math.max(...closedTrades.map(t => t.pnl || 0), 0);

          setStats({
            totalTrades,
            winningTrades,
            losingTrades,
            totalPnL,
            highestPnL
          });
        }
      } catch (error) {
        console.error('Error:', error);
      }
    };

    fetchStats();
  }, [user]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Trading Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's your trading overview.</p>
        </div>
      </div>
      
      <MarketTicker />
      <MetricsGrid stats={stats} />
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ConfidenceIndex />
        </div>
        <div>
          <TopTrades />
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PerformanceChart />
        <div className="trading-card">
          <h3 className="text-lg font-semibold mb-4">Quick Stats</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-muted/30 rounded-lg">
              <span className="text-sm">Total Trades</span>
              <span className="font-semibold">{stats.totalTrades}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-muted/30 rounded-lg">
              <span className="text-sm">Win Rate</span>
              <span className="font-semibold">
                {stats.totalTrades > 0 
                  ? ((stats.winningTrades / (stats.winningTrades + stats.losingTrades)) * 100).toFixed(1)
                  : 0
                }%
              </span>
            </div>
            <div className="flex justify-between items-center p-3 bg-muted/30 rounded-lg">
              <span className="text-sm">Total P&L</span>
              <span className={`font-semibold ${stats.totalPnL >= 0 ? 'profit-text' : 'loss-text'}`}>
                ₹{stats.totalPnL.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
