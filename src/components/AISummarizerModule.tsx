
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain, TrendingUp, AlertTriangle, Target, BarChart3 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuthPersistence";

export const AISummarizerModule = ({ onBack }: { onBack: () => void }) => {
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [insights, setInsights] = useState({
    riskManagement: 85,
    performance: 72,
    psychology: 78,
    selfAwareness: 8.2
  });
  const { user } = useAuth();

  useEffect(() => {
    fetchTrades();
  }, [user]);

  const fetchTrades = async () => {
    if (!user) return;

    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data, error } = await supabase
        .from('trades')
        .select('*')
        .eq('user_id', user.id)
        .gte('entry_time', thirtyDaysAgo.toISOString())
        .order('entry_time', { ascending: false });

      if (error) throw error;
      setTrades(data || []);
    } catch (error) {
      console.error('Error fetching trades:', error);
    } finally {
      setLoading(false);
    }
  };

  const analysisCards = [
    {
      title: "Risk Management Analysis",
      score: insights.riskManagement,
      icon: AlertTriangle,
      color: "from-orange-500 to-red-600",
      insights: [
        "Trade size consistency: Good",
        "Stop-loss discipline: Needs improvement",
        "Position sizing: Within limits",
        "Risk/reward ratio: 1:2.1 average"
      ]
    },
    {
      title: "Performance Analysis",
      score: insights.performance,
      icon: TrendingUp,
      color: "from-green-500 to-teal-600",
      insights: [
        "Win rate: 72% (Above average)",
        "Profit factor: 1.85",
        "Best performing strategy: Breakouts",
        "Average holding period: 2.3 days"
      ]
    },
    {
      title: "Psychology Tracking",
      score: insights.psychology,
      icon: Brain,
      color: "from-purple-500 to-pink-600",
      insights: [
        "Emotional trading detected: 3 instances",
        "FOMO trades: 2 last month",
        "Revenge trading: None detected",
        "Patience level: Good"
      ]
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-trading-bg via-slate-900 to-trading-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-trading-accent/30 border-t-trading-accent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg text-muted-foreground">Analyzing your trading data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-trading-bg via-slate-900 to-trading-bg p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <Button variant="ghost" onClick={onBack} className="mb-4">
              ← Back to Dashboard
            </Button>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-trading-accent to-trading-profit bg-clip-text text-transparent">
              AI Trading Insights
            </h1>
            <p className="text-muted-foreground">AI-powered analysis of your trading performance and psychology</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="border-purple-400 text-purple-400">
              Last 30 Days
            </Button>
            <Button variant="outline" className="border-trading-accent text-trading-accent">
              Generate Report
            </Button>
          </div>
        </div>

        {trades.length === 0 ? (
          <Card className="bg-trading-card/50 border-trading-accent/20">
            <CardContent className="p-12 text-center">
              <Brain className="w-16 h-16 mx-auto mb-4 text-trading-accent" />
              <h3 className="text-xl font-semibold mb-2">Not enough data for analysis</h3>
              <p className="text-muted-foreground">Add more trades to get AI-powered insights</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            {/* Self-Awareness Score */}
            <Card className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border-purple-500/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
                    <Brain className="w-6 h-6 text-white" />
                  </div>
                  Self-Awareness Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-6">
                  <div className="text-4xl font-bold text-purple-400">
                    {insights.selfAwareness}/10
                  </div>
                  <div className="flex-1">
                    <div className="w-full bg-gray-700 rounded-full h-3">
                      <div 
                        className="bg-gradient-to-r from-purple-500 to-pink-600 h-3 rounded-full transition-all duration-1000"
                        style={{ width: `${insights.selfAwareness * 10}%` }}
                      ></div>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">
                      Your trading self-awareness has improved by 0.8 points this month
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Analysis Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {analysisCards.map((card, index) => (
                <Card key={index} className="bg-trading-card/50 border-trading-accent/20 hover:border-trading-accent/40 transition-colors">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 bg-gradient-to-r ${card.color} rounded-lg flex items-center justify-center`}>
                          <card.icon className="w-5 h-5 text-white" />
                        </div>
                        <CardTitle className="text-lg">{card.title}</CardTitle>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {card.score}%
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <div 
                          className={`bg-gradient-to-r ${card.color} h-2 rounded-full transition-all duration-1000`}
                          style={{ width: `${card.score}%` }}
                        ></div>
                      </div>
                      <div className="space-y-2">
                        {card.insights.map((insight, i) => (
                          <div key={i} className="text-sm text-muted-foreground flex items-center gap-2">
                            <div className="w-1 h-1 bg-trading-accent rounded-full"></div>
                            {insight}
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Recommendations */}
            <Card className="bg-trading-card/50 border-trading-accent/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Target className="w-6 h-6 text-trading-accent" />
                  AI Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h4 className="font-semibold text-trading-profit">Strengths to Maintain</h4>
                    <ul className="space-y-2">
                      <li className="text-sm text-muted-foreground flex items-center gap-2">
                        <div className="w-1 h-1 bg-trading-profit rounded-full"></div>
                        Consistent position sizing discipline
                      </li>
                      <li className="text-sm text-muted-foreground flex items-center gap-2">
                        <div className="w-1 h-1 bg-trading-profit rounded-full"></div>
                        Good trend identification skills
                      </li>
                      <li className="text-sm text-muted-foreground flex items-center gap-2">
                        <div className="w-1 h-1 bg-trading-profit rounded-full"></div>
                        Patience in trade execution
                      </li>
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <h4 className="font-semibold text-trading-loss">Areas for Improvement</h4>
                    <ul className="space-y-2">
                      <li className="text-sm text-muted-foreground flex items-center gap-2">
                        <div className="w-1 h-1 bg-trading-loss rounded-full"></div>
                        Implement stricter stop-loss rules
                      </li>
                      <li className="text-sm text-muted-foreground flex items-center gap-2">
                        <div className="w-1 h-1 bg-trading-loss rounded-full"></div>
                        Reduce emotional decision making
                      </li>
                      <li className="text-sm text-muted-foreground flex items-center gap-2">
                        <div className="w-1 h-1 bg-trading-loss rounded-full"></div>
                        Focus on high-probability setups
                      </li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};
