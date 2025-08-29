
import { TrendingUp, Percent, Target, BarChart3 } from "lucide-react";

interface Stats {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  totalPnL: number;
  highestPnL: number;
}

interface MetricsGridProps {
  stats: Stats;
}

export const MetricsGrid = ({ stats }: MetricsGridProps) => {
  const winRate = stats.totalTrades > 0 
    ? ((stats.winningTrades / (stats.winningTrades + stats.losingTrades)) * 100) 
    : 0;

  const metrics = [
    {
      title: "Highest P&L",
      value: `₹${stats.highestPnL.toLocaleString('en-IN')}`,
      change: stats.highestPnL > 0 ? `Best performing trade` : "No profitable trades yet",
      icon: TrendingUp,
      positive: stats.highestPnL > 0
    },
    {
      title: "Win Rate",
      value: `${winRate.toFixed(1)}%`,
      change: `${stats.winningTrades} wins, ${stats.losingTrades} losses`,
      icon: Percent,
      positive: winRate > 50
    },
    {
      title: "Total P&L",
      value: `₹${stats.totalPnL.toLocaleString('en-IN')}`,
      change: stats.totalPnL >= 0 ? "Profitable overall" : "Need improvement",
      icon: Target,
      positive: stats.totalPnL >= 0
    },
    {
      title: "Total Trades",
      value: stats.totalTrades.toString(),
      change: `Active trading account`,
      icon: BarChart3,
      positive: true
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {metrics.map((metric) => (
        <div key={metric.title} className="metric-card">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <metric.icon className="w-5 h-5 text-trading-accent" />
              <span className="text-sm text-muted-foreground">{metric.title}</span>
            </div>
          </div>
          <div className="text-2xl font-bold text-foreground">{metric.value}</div>
          <div className={`text-sm ${metric.positive ? 'profit-text' : 'loss-text'}`}>
            {metric.change}
          </div>
        </div>
      ))}
    </div>
  );
};
