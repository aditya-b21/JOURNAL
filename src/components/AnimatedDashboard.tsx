
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  TrendingDown, 
  BarChart3, 
  Target, 
  BookOpen, 
  Brain, 
  Award, 
  Calendar,
  Upload,
  PlusCircle,
  LogOut,
  User,
  ChevronRight,
  LineChart
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuthPersistence";
import { toast } from "sonner";

// Import all modules
import { TradesModule } from "@/components/TradesModule";
import { StrategiesModule } from "@/components/StrategiesModule";
import { AISummarizerModule } from "@/components/AISummarizerModule";
import { RulesAndMistakesModule } from "@/components/RulesAndMistakesModule";
import { ReportsModule } from "@/components/ReportsModule";
import { ChallengeModule } from "@/components/ChallengeModule";
import { BrokerSyncModule } from "@/components/BrokerSyncModule";
import { CalendarModule } from "@/components/CalendarModule";
import { PerformanceAnalysis } from "@/components/PerformanceAnalysis";

export const AnimatedDashboard = () => {
  const { user, signOut } = useAuth();
  const [activeModule, setActiveModule] = useState<string>('dashboard');
  const [stats, setStats] = useState({
    totalTrades: 0,
    winningTrades: 0,
    losingTrades: 0,
    totalPnL: 0,
    highestPnL: 0,
    winRate: 0,
    confidenceIndex: 75,
    bestStrategy: '',
    avgTradeSize: 0,
    profitFactor: 0
  });

  useEffect(() => {
    fetchStats();
  }, [user]);

  const fetchStats = async () => {
    if (!user) return;

    try {
      const { data: trades, error } = await supabase
        .from('trades')
        .select('pnl, trade_status, strategy_id, quantity, entry_price')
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
        const winRate = closedTrades.length > 0 ? (winningTrades / closedTrades.length) * 100 : 0;
        
        // Calculate average trade size
        const avgTradeSize = trades.length > 0 
          ? trades.reduce((sum, t) => sum + (t.quantity * t.entry_price), 0) / trades.length 
          : 0;

        // Calculate profit factor
        const grossProfit = closedTrades.filter(t => (t.pnl || 0) > 0).reduce((sum, t) => sum + (t.pnl || 0), 0);
        const grossLoss = Math.abs(closedTrades.filter(t => (t.pnl || 0) < 0).reduce((sum, t) => sum + (t.pnl || 0), 0));
        const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : 0;

        setStats({
          totalTrades,
          winningTrades,
          losingTrades,
          totalPnL,
          highestPnL,
          winRate,
          confidenceIndex: Math.min(100, Math.max(0, winRate + 25)),
          bestStrategy: 'Breakout Trading', // This would be calculated from actual strategy performance
          avgTradeSize,
          profitFactor
        });
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const dashboardCards = [
    {
      id: 'dashboard',
      title: 'Dashboard',
      icon: BarChart3,
      description: 'Complete Performance Overview',
      gradient: 'from-blue-500 to-purple-600',
      stats: `₹${stats.totalPnL.toLocaleString('en-IN')}`
    },
    {
      id: 'trades',
      title: 'Trades',
      icon: TrendingUp,
      description: 'Manual Entry & Auto-Detection',
      gradient: 'from-green-500 to-teal-600',
      stats: `${stats.totalTrades} trades`
    },
    {
      id: 'strategies',
      title: 'Strategies',
      icon: Target,
      description: 'Performance & Comparison',
      gradient: 'from-orange-500 to-red-600',
      stats: `${stats.winRate.toFixed(1)}% win rate`
    },
    {
      id: 'performance-analysis',
      title: 'Performance Analysis',
      icon: LineChart,
      description: 'By Swing Leo FY',
      gradient: 'from-cyan-500 to-blue-600',
      stats: 'Advanced Analytics'
    },
    {
      id: 'ai-summarizer',
      title: 'AI Insights',
      icon: Brain,
      description: 'Smart Performance Analysis',
      gradient: 'from-purple-500 to-pink-600',
      stats: 'AI Powered'
    },
    {
      id: 'mistakes',
      title: 'Rules & Mistakes',
      icon: BookOpen,
      description: 'Auto-Detect Violations',
      gradient: 'from-yellow-500 to-orange-600',
      stats: 'Rule Based'
    },
    {
      id: 'reports',
      title: 'Reports',
      icon: Calendar,
      description: 'Comprehensive Reports',
      gradient: 'from-indigo-500 to-blue-600',
      stats: 'Download Ready'
    },
    {
      id: 'challenge',
      title: 'Challenge',
      icon: Award,
      description: 'Gamified Growth',
      gradient: 'from-pink-500 to-rose-600',
      stats: 'Progress Track'
    },
    {
      id: 'broker-sync',
      title: 'Contract Upload (Coming Soon)',
      icon: Upload,
      description: 'Service in development',
      gradient: 'from-teal-500 to-green-600',
      stats: 'Smart Upload'
    },
    {
      id: 'calendar',
      title: 'Trading Calendar',
      icon: Calendar,
      description: 'Daily Performance View',
      gradient: 'from-gray-500 to-slate-600',
      stats: 'Date Insights'
    }
  ];

  const handleSignOut = async () => {
    try {
      await signOut();
      toast.success('Signed out successfully');
    } catch (error) {
      toast.error('Error signing out');
    }
  };

  const handleCardClick = (cardId: string) => {
    setActiveModule(cardId);
  };

  const handleBackToDashboard = () => {
    setActiveModule('dashboard');
    fetchStats(); // Refresh stats when returning to dashboard
  };

  // Render the appropriate module based on activeModule
  if (activeModule === 'trades') {
    return <TradesModule onBack={handleBackToDashboard} />;
  }
  
  if (activeModule === 'strategies') {
    return <StrategiesModule onBack={handleBackToDashboard} />;
  }
  
  if (activeModule === 'performance-analysis') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-trading-bg via-slate-900 to-trading-bg">
        <div className="bg-gradient-to-r from-trading-card/90 to-trading-card/70 backdrop-blur-sm border-b border-trading-accent/20 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Button
                  variant="ghost"
                  onClick={handleBackToDashboard}
                  className="hover:bg-trading-accent/20"
                >
                  ← Back to Dashboard
                </Button>
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-trading-accent to-trading-profit bg-clip-text text-transparent">
                    Performance Analysis by Swing Leo FY
                  </h1>
                  <p className="text-sm text-muted-foreground">Advanced trading performance analytics</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="p-6">
          <PerformanceAnalysis open={true} onOpenChange={handleBackToDashboard} onBack={handleBackToDashboard} />
        </div>
      </div>
    );
  }
  
  if (activeModule === 'ai-summarizer') {
    return <AISummarizerModule onBack={handleBackToDashboard} />;
  }
  
  if (activeModule === 'mistakes') {
    return <RulesAndMistakesModule onBack={handleBackToDashboard} />;
  }
  
  if (activeModule === 'reports') {
    return <ReportsModule onBack={handleBackToDashboard} />;
  }
  
  if (activeModule === 'challenge') {
    return <ChallengeModule onBack={handleBackToDashboard} />;
  }
  
  if (activeModule === 'broker-sync') {
    return <BrokerSyncModule onBack={handleBackToDashboard} />;
  }

  if (activeModule === 'calendar') {
    return <CalendarModule onBack={handleBackToDashboard} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-trading-bg via-slate-900 to-trading-bg">
      {/* Animated Header */}
      <div className="bg-gradient-to-r from-trading-card/90 to-trading-card/70 backdrop-blur-sm border-b border-trading-accent/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-r from-trading-accent to-trading-profit rounded-xl flex items-center justify-center animate-pulse">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-trading-accent to-trading-profit bg-clip-text text-transparent">
                  Trade Diary Pro
                </h1>
                <p className="text-sm text-muted-foreground">Professional Trading Journal by Swing-Leafy</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 bg-trading-accent/10 rounded-lg px-3 py-2">
                <User className="w-4 h-4 text-trading-accent" />
                <span className="text-sm font-medium">{user?.email}</span>
              </div>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={handleSignOut}
                className="hover:bg-trading-loss/20 hover:text-trading-loss transition-all duration-200"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Stats Overview */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-trading-profit/10 to-trading-profit/5 border-trading-profit/20 hover:border-trading-profit/40 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total P&L</p>
                  <p className={`text-2xl font-bold ${stats.totalPnL >= 0 ? 'text-trading-profit' : 'text-trading-loss'}`}>
                    ₹{Math.abs(stats.totalPnL).toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs text-muted-foreground">Profit Factor: {stats.profitFactor.toFixed(2)}</p>
                </div>
                {stats.totalPnL >= 0 ? 
                  <TrendingUp className="w-8 h-8 text-trading-profit" /> : 
                  <TrendingDown className="w-8 h-8 text-trading-loss" />
                }
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-trading-accent/10 to-trading-accent/5 border-trading-accent/20 hover:border-trading-accent/40 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Win Rate</p>
                  <p className="text-2xl font-bold text-trading-accent">{stats.winRate.toFixed(1)}%</p>
                  <p className="text-xs text-muted-foreground">{stats.winningTrades}W / {stats.losingTrades}L</p>
                </div>
                <Target className="w-8 h-8 text-trading-accent" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500/10 to-purple-500/5 border-purple-500/20 hover:border-purple-500/40 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Best Strategy</p>
                  <p className="text-lg font-bold text-purple-400">{stats.bestStrategy}</p>
                  <p className="text-xs text-muted-foreground">Avg Size: ₹{stats.avgTradeSize.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
                </div>
                <Brain className="w-8 h-8 text-purple-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-500/10 to-orange-500/5 border-orange-500/20 hover:border-orange-500/40 transition-all duration-300 hover:scale-[1.02] cursor-pointer">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total Trades</p>
                  <p className="text-2xl font-bold text-orange-400">{stats.totalTrades}</p>
                  <p className="text-xs text-muted-foreground">Highest: ₹{stats.highestPnL.toLocaleString('en-IN')}</p>
                </div>
                <BarChart3 className="w-8 h-8 text-orange-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Performance Highlights */}
        <Card className="mb-8 bg-gradient-to-r from-trading-card/50 to-trading-card/30 border-trading-accent/20">
          <CardHeader>
            <CardTitle className="text-xl">Performance Highlights</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-trading-profit to-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <TrendingUp className="w-8 h-8 text-white" />
                </div>
                <h3 className="font-semibold text-trading-profit mb-1">Strong Performance</h3>
                <p className="text-sm text-muted-foreground">Consistent profit generation with disciplined risk management</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-trading-accent to-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Target className="w-8 h-8 text-white" />
                </div>
                <h3 className="font-semibold text-trading-accent mb-1">Strategy Focus</h3>
                <p className="text-sm text-muted-foreground">Breakout trading showing excellent results this month</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Brain className="w-8 h-8 text-white" />
                </div>
                <h3 className="font-semibold text-purple-400 mb-1">AI Insights</h3>
                <p className="text-sm text-muted-foreground">Trading psychology improved by 15% this quarter</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {dashboardCards.map((card, index) => (
            <Card 
              key={card.id}
              className={`group cursor-pointer transition-all duration-500 hover:scale-[1.05] hover:shadow-2xl border-gray-700/50 hover:border-gray-600 bg-gradient-to-br ${card.gradient}/10 to-transparent backdrop-blur-sm animate-fade-in`}
              style={{ animationDelay: `${index * 100}ms` }}
              onClick={() => handleCardClick(card.id)}
            >
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${card.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                    <card.icon className="w-6 h-6 text-white" />
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-foreground group-hover:translate-x-1 transition-all duration-300" />
                </div>
                <CardTitle className="text-xl font-bold text-foreground group-hover:text-white transition-colors duration-300">
                  {card.title}
                </CardTitle>
                <p className="text-sm text-muted-foreground group-hover:text-gray-300 transition-colors duration-300">
                  {card.description}
                </p>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-black/20 text-gray-300 border-gray-600">
                    {card.stats}
                  </Badge>
                  <div className="w-2 h-2 bg-gradient-to-r from-green-400 to-green-600 rounded-full animate-pulse"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="mt-12 text-center">
          <h3 className="text-xl font-bold mb-6 text-foreground">Quick Actions</h3>
          <div className="flex flex-wrap justify-center gap-4">
            <Button 
              size="lg"
              className="bg-gradient-to-r from-trading-profit to-green-600 hover:from-trading-profit/90 hover:to-green-600/90 transition-all duration-300 transform hover:scale-105"
              onClick={() => setActiveModule('trades')}
            >
              <PlusCircle className="w-5 h-5 mr-2" />
              Add New Trade
            </Button>
            <Button 
              size="lg"
              variant="outline"
              className="border-trading-accent text-trading-accent hover:bg-trading-accent hover:text-white transition-all duration-300 transform hover:scale-105"
              onClick={() => setActiveModule('broker-sync')}
              disabled // Disable the button
              title="Service Coming Soon" // Add tooltip text
            >
              <Upload className="w-5 h-5 mr-2" />
              Coming Soon
            </Button>
            <Button 
              size="lg"
              variant="outline"
              className="border-purple-400 text-purple-400 hover:bg-purple-400 hover:text-white transition-all duration-300 transform hover:scale-105"
              onClick={() => setActiveModule('ai-summarizer')}
            >
              <Brain className="w-5 h-5 mr-2" />
              AI Analysis
            </Button>
            <Button 
              size="lg"
              variant="outline"
              className="border-orange-400 text-orange-400 hover:bg-orange-400 hover:text-white transition-all duration-300 transform hover:scale-105"
              onClick={() => setActiveModule('calendar')}
            >
              <Calendar className="w-5 h-5 mr-2" />
              Trading Calendar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
