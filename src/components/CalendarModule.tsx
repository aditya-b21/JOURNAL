import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  CalendarDays, 
  TrendingUp, 
  TrendingDown, 
  Target, 
  Trophy, 
  BarChart3, 
  Calendar as CalendarIcon,
  Clock,
  DollarSign,
  Percent
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuthPersistence";
import { toast } from "sonner";

interface DayData {
  date: string;
  trades: any[];
  rules_followed: any[];
  rules_broken: any[];
  challenges: any[];
  total_pnl: number;
  win_rate: number;
  trade_count: number;
}

interface MonthlyStats {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  totalPnL: number;
  bestDay: { date: string; pnl: number };
  worstDay: { date: string; pnl: number };
  avgTradesPerDay: number;
  profitableDays: number;
}

export const CalendarModule = ({ onBack }: { onBack: () => void }) => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedMonth, setSelectedMonth] = useState<Date>(new Date());
  const [selectedDayData, setSelectedDayData] = useState<DayData | null>(null);
  const [showDayDetails, setShowDayDetails] = useState(false);
  const [trades, setTrades] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [challenges, setChallenges] = useState<any[]>([]);
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, selectedMonth]);

  const fetchData = async () => {
    if (!user) return;

    try {
      // Get start and end of selected month
      const startOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1);
      const endOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0);

      // Fetch trades for the selected month
      const { data: tradesData, error: tradesError } = await supabase
        .from('trades')
        .select('*')
        .eq('user_id', user.id)
        .gte('entry_time', startOfMonth.toISOString())
        .lte('entry_time', endOfMonth.toISOString());

      if (tradesError) throw tradesError;
      setTrades(tradesData || []);

      // Fetch rules
      const { data: rulesData, error: rulesError } = await supabase
        .from('trading_rules' as any)
        .select('*')
        .eq('user_id', user.id);

      if (rulesError) {
        console.error('Error fetching rules:', rulesError);
      } else {
        setRules(rulesData || []);
      }

      // Fetch user challenges
      const { data: challengesData, error: challengesError } = await supabase
        .from('user_challenges' as any)
        .select(`
          *,
          challenge:trading_challenges(*)
        `)
        .eq('user_id', user.id);

      if (challengesError) {
        console.error('Error fetching challenges:', challengesError);
      } else {
        setChallenges(challengesData || []);
      }

      // Calculate monthly statistics
      calculateMonthlyStats(tradesData || []);

    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to fetch calendar data');
    } finally {
      setLoading(false);
    }
  };

  const calculateMonthlyStats = (tradesData: any[]) => {
    if (tradesData.length === 0) {
      setMonthlyStats(null);
      return;
    }

    const winningTrades = tradesData.filter(t => (t.pnl || 0) > 0).length;
    const losingTrades = tradesData.filter(t => (t.pnl || 0) < 0).length;
    const totalPnL = tradesData.reduce((sum, t) => sum + (t.pnl || 0), 0);

    // Group trades by day to find best/worst days
    const dailyPnL: { [key: string]: number } = {};
    tradesData.forEach(trade => {
      const date = trade.entry_time.split('T')[0];
      dailyPnL[date] = (dailyPnL[date] || 0) + (trade.pnl || 0);
    });

    const dailyEntries = Object.entries(dailyPnL);
    const bestDay = dailyEntries.reduce((best, [date, pnl]) => 
      pnl > best.pnl ? { date, pnl } : best, 
      { date: '', pnl: -Infinity }
    );
    const worstDay = dailyEntries.reduce((worst, [date, pnl]) => 
      pnl < worst.pnl ? { date, pnl } : worst,
      { date: '', pnl: Infinity }
    );

    const daysInMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0).getDate();
    const profitableDays = dailyEntries.filter(([, pnl]) => pnl > 0).length;

    setMonthlyStats({
      totalTrades: tradesData.length,
      winningTrades,
      losingTrades,
      totalPnL,
      bestDay: bestDay.pnl !== -Infinity ? bestDay : { date: '-', pnl: 0 },
      worstDay: worstDay.pnl !== Infinity ? worstDay : { date: '-', pnl: 0 },
      avgTradesPerDay: tradesData.length / daysInMonth,
      profitableDays
    });
  };

  const getDayData = (date: Date): DayData => {
    const dateStr = date.toISOString().split('T')[0];
    
    const dayTrades = trades.filter(trade => 
      trade.entry_time && trade.entry_time.split('T')[0] === dateStr
    );

    const totalPnl = dayTrades.reduce((sum, trade) => sum + (trade.pnl || 0), 0);
    const winningTrades = dayTrades.filter(trade => (trade.pnl || 0) > 0).length;
    const winRate = dayTrades.length > 0 ? (winningTrades / dayTrades.length) * 100 : 0;

    return {
      date: dateStr,
      trades: dayTrades,
      rules_followed: [],
      rules_broken: [],
      challenges: challenges,
      total_pnl: totalPnl,
      win_rate: winRate,
      trade_count: dayTrades.length
    };
  };

  const handleDayClick = (date: Date) => {
    setSelectedDate(date);
    setSelectedDayData(getDayData(date));
    setShowDayDetails(true);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(value);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-trading-bg via-slate-900 to-trading-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-trading-accent/30 border-t-trading-accent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg text-muted-foreground">Loading calendar...</p>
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
              Trading Calendar
            </h1>
            <p className="text-muted-foreground">Track your daily trading activities and performance</p>
          </div>
        </div>

        {/* Month Statistics Cards */}
        {monthlyStats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card className="bg-trading-card/50 border-trading-accent/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Trades</p>
                    <p className="text-2xl font-bold">{monthlyStats.totalTrades}</p>
                  </div>
                  <BarChart3 className="w-8 h-8 text-trading-accent" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-trading-card/50 border-trading-accent/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Win Rate</p>
                    <p className={`text-2xl font-bold ${
                      monthlyStats.totalTrades > 0 && 
                      (monthlyStats.winningTrades / monthlyStats.totalTrades) * 100 >= 50 
                        ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {monthlyStats.totalTrades > 0 
                        ? ((monthlyStats.winningTrades / monthlyStats.totalTrades) * 100).toFixed(1)
                        : 0
                      }%
                    </p>
                  </div>
                  <Percent className="w-8 h-8 text-trading-accent" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-trading-card/50 border-trading-accent/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total P&L</p>
                    <p className={`text-2xl font-bold ${
                      monthlyStats.totalPnL >= 0 ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {formatCurrency(monthlyStats.totalPnL)}
                    </p>
                  </div>
                  <DollarSign className="w-8 h-8 text-trading-accent" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-trading-card/50 border-trading-accent/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Profitable Days</p>
                    <p className="text-2xl font-bold text-green-400">{monthlyStats.profitableDays}</p>
                  </div>
                  <Trophy className="w-8 h-8 text-trading-accent" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Calendar */}
          <div className="lg:col-span-3">
            <Card className="bg-trading-card/50 border-trading-accent/20">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="w-5 h-5" />
                    Trading Calendar
                  </div>
                  <Select 
                    value={`${selectedMonth.getFullYear()}-${selectedMonth.getMonth()}`}
                    onValueChange={(value) => {
                      const [year, month] = value.split('-');
                      setSelectedMonth(new Date(parseInt(year), parseInt(month)));
                    }}
                  >
                    <SelectTrigger className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 12 }, (_, i) => {
                        const date = new Date(selectedMonth.getFullYear(), i);
                        return (
                          <SelectItem key={i} value={`${selectedMonth.getFullYear()}-${i}`}>
                            {date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && handleDayClick(date)}
                  month={selectedMonth}
                  onMonthChange={setSelectedMonth}
                  className="rounded-md border"
                  modifiers={{
                    profitable: (day) => getDayData(day).total_pnl > 0,
                    loss: (day) => getDayData(day).total_pnl < 0,
                    breakeven: (day) => getDayData(day).total_pnl === 0 && getDayData(day).trade_count > 0
                  }}
                  modifiersClassNames={{
                    profitable: "bg-green-500/20 text-green-400 font-bold",
                    loss: "bg-red-500/20 text-red-400 font-bold",
                    breakeven: "bg-yellow-500/20 text-yellow-400 font-bold"
                  }}
                />
                <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span>Profitable Days</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <span>Loss Days</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                    <span>Breakeven Days</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-gray-500"></div>
                    <span>No Trading</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Side Panel */}
          <div className="space-y-6">
            {/* Best & Worst Days */}
            {monthlyStats && (
              <Card className="bg-trading-card/50 border-trading-accent/20">
                <CardHeader>
                  <CardTitle>Performance Highlights</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-green-400">Best Day</p>
                    <div className="bg-green-500/10 p-3 rounded-lg">
                      <p className="text-sm">{monthlyStats.bestDay.date !== '-' ? 
                        new Date(monthlyStats.bestDay.date).toLocaleDateString() : 'No data'}</p>
                      <p className="font-bold text-green-400">{formatCurrency(monthlyStats.bestDay.pnl)}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-red-400">Worst Day</p>
                    <div className="bg-red-500/10 p-3 rounded-lg">
                      <p className="text-sm">{monthlyStats.worstDay.date !== '-' ? 
                        new Date(monthlyStats.worstDay.date).toLocaleDateString() : 'No data'}</p>
                      <p className="font-bold text-red-400">{formatCurrency(monthlyStats.worstDay.pnl)}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Avg Trades/Day</p>
                    <div className="bg-trading-accent/10 p-3 rounded-lg">
                      <p className="font-bold">{monthlyStats.avgTradesPerDay.toFixed(1)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Active Rules & Challenges */}
            <Card className="bg-trading-card/50 border-trading-accent/20">
              <CardHeader>
                <CardTitle>Active Items</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm font-medium mb-2">Trading Rules ({rules.filter(r => r.is_active).length})</p>
                  {rules.filter(r => r.is_active).slice(0, 3).map((rule) => (
                    <div key={rule.id} className="bg-trading-accent/10 p-2 rounded text-xs mb-2">
                      <p className="font-medium">{rule.title}</p>
                    </div>
                  ))}
                </div>
                <div>
                  <p className="text-sm font-medium mb-2">Challenges ({challenges.length})</p>
                  {challenges.slice(0, 3).map((challenge) => (
                    <div key={challenge.id} className="bg-blue-500/10 p-2 rounded text-xs mb-2">
                      <p className="font-medium">{challenge.challenge?.name || 'Challenge'}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Day Details Dialog */}
        <Dialog open={showDayDetails} onOpenChange={setShowDayDetails}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CalendarIcon className="w-5 h-5" />
                Trading Activity - {selectedDayData?.date ? new Date(selectedDayData.date).toLocaleDateString() : ''}
              </DialogTitle>
            </DialogHeader>
            
            {selectedDayData && (
              <div className="space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card className="bg-trading-card/30">
                    <CardContent className="p-4 text-center">
                      <BarChart3 className="w-6 h-6 mx-auto mb-2 text-trading-accent" />
                      <p className="text-xs text-muted-foreground">Trades</p>
                      <p className="text-lg font-bold">{selectedDayData.trade_count}</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-trading-card/30">
                    <CardContent className="p-4 text-center">
                      <Target className="w-6 h-6 mx-auto mb-2 text-green-400" />
                      <p className="text-xs text-muted-foreground">Win Rate</p>
                      <p className="text-lg font-bold">{selectedDayData.win_rate.toFixed(1)}%</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-trading-card/30">
                    <CardContent className="p-4 text-center">
                      <DollarSign className="w-6 h-6 mx-auto mb-2 text-trading-accent" />
                      <p className="text-xs text-muted-foreground">P&L</p>
                      <p className={`text-lg font-bold ${
                        selectedDayData.total_pnl >= 0 ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {formatCurrency(selectedDayData.total_pnl)}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="bg-trading-card/30">
                    <CardContent className="p-4 text-center">
                      <Clock className="w-6 h-6 mx-auto mb-2 text-blue-400" />
                      <p className="text-xs text-muted-foreground">Status</p>
                      <Badge variant={selectedDayData.total_pnl >= 0 ? 'default' : 'destructive'}>
                        {selectedDayData.total_pnl > 0 ? 'Profitable' : 
                         selectedDayData.total_pnl < 0 ? 'Loss' : 
                         selectedDayData.trade_count > 0 ? 'Breakeven' : 'No Trades'}
                      </Badge>
                    </CardContent>
                  </Card>
                </div>

                {/* Trades List */}
                {selectedDayData.trades.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Trades ({selectedDayData.trades.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {selectedDayData.trades.map((trade) => (
                          <div key={trade.id} className="bg-trading-card/20 p-4 rounded-lg">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className={`w-3 h-3 rounded-full ${
                                  trade.trade_type === 'BUY' ? 'bg-green-400' : 'bg-red-400'
                                }`} />
                                <div>
                                  <p className="font-semibold">{trade.symbol}</p>
                                  <p className="text-sm text-muted-foreground">
                                    {trade.trade_type} • {trade.quantity} @ {formatCurrency(trade.entry_price)}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {new Date(trade.entry_time).toLocaleTimeString()}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <Badge variant={trade.trade_status === 'OPEN' ? 'secondary' : 'default'}>
                                  {trade.trade_status}
                                </Badge>
                                {trade.pnl && (
                                  <p className={`text-sm mt-1 font-semibold ${
                                    trade.pnl >= 0 ? 'text-green-400' : 'text-red-400'
                                  }`}>
                                    {formatCurrency(trade.pnl)}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {selectedDayData.trade_count === 0 && (
                  <div className="text-center py-12">
                    <CalendarDays className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-lg font-semibold mb-2">No Trading Activity</p>
                    <p className="text-muted-foreground">No trades were recorded on this day</p>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};
