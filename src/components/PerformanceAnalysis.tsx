
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuthPersistence";
import { TrendingUp, TrendingDown, BarChart3, Plus, Edit, Trash2, X } from "lucide-react";
import { AddPerformanceTradeDialog } from "@/components/AddPerformanceTradeDialog";
import { toast } from "sonner";

interface PerformanceTrade {
  id: string;
  symbol: string;
  trade_type: "BUY" | "SELL";
  quantity: number;
  entry_price: number;
  exit_price?: number;
  entry_time: string;
  exit_time?: string;
  pnl?: number;
  pnl_percentage?: number;
  trade_status: string;
}

interface PerformanceData {
  sno: number;
  id: string;
  symbol: string;
  entryPrice: number;
  entryDate: string;
  result: 'WIN' | 'LOSS' | 'PENDING';
  percentage: number;
}

interface PerformanceAnalysisProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBack?: () => void;
}

export const PerformanceAnalysis = ({ open, onOpenChange, onBack }: PerformanceAnalysisProps) => {
  const [performanceTrades, setPerformanceTrades] = useState<PerformanceTrade[]>([]);
  const [performanceData, setPerformanceData] = useState<PerformanceData[]>([]);
  const [timeframe, setTimeframe] = useState<string>('1month');
  const [loading, setLoading] = useState(true);
  const [winRate, setWinRate] = useState(0);
  const [totalPnL, setTotalPnL] = useState(0);
  const [showAddTrade, setShowAddTrade] = useState(false);
  const { user } = useAuth();

  const handleClose = () => {
    onOpenChange(false);
    onBack?.();
  }

  const handleBack = () => {
    onOpenChange(false);
    onBack?.();
  };

  useEffect(() => {
    if ((open || onBack) && user) {
      fetchPerformanceTrades();
    }
  }, [open, onBack, user, timeframe]);

  const getDateRange = (timeframe: string) => {
    const now = new Date();
    const startDate = new Date();
    
    switch (timeframe) {
      case 'weekly':
        startDate.setDate(now.getDate() - 7);
        break;
      case '15days':
        startDate.setDate(now.getDate() - 15);
        break;
      case '1month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case '2months':
        startDate.setMonth(now.getMonth() - 2);
        break;
      case '6months':
        startDate.setMonth(now.getMonth() - 6);
        break;
      case '1year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      case '5years':
        startDate.setFullYear(now.getFullYear() - 5);
        break;
      default:
        startDate.setMonth(now.getMonth() - 1);
    }
    
    return startDate.toISOString();
  };

  const fetchPerformanceTrades = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const startDate = getDateRange(timeframe);
      
      const { data, error } = await supabase
        .from('performance_trades')
        .select('*')
        .eq('user_id', user.id)
        .gte('entry_time', startDate)
        .order('entry_time', { ascending: false });

      if (error) {
        console.error('Error fetching performance trades:', error);
        return;
      }

      if (data) {
        setPerformanceTrades(data);
        processPerformanceData(data);
      }
    } catch (error) {
      console.error('Error fetching performance trades:', error);
    } finally {
      setLoading(false);
    }
  };

  const processPerformanceData = (tradesData: PerformanceTrade[]) => {
    const performance: PerformanceData[] = tradesData.map((trade, index) => {
      let result: 'WIN' | 'LOSS' | 'PENDING' = 'PENDING';
      let percentage = 0;

      if (trade.exit_price && trade.pnl !== null && trade.pnl !== undefined) {
        result = trade.pnl > 0 ? 'WIN' : 'LOSS';
        percentage = trade.pnl_percentage || 0;
      }

      return {
        sno: index + 1,
        id: trade.id,
        symbol: trade.symbol,
        entryPrice: trade.entry_price,
        entryDate: new Date(trade.entry_time).toLocaleDateString(),
        result,
        percentage
      };
    });

    setPerformanceData(performance);

    // Calculate overall statistics
    const completedTrades = performance.filter(p => p.result !== 'PENDING');
    const winningTrades = completedTrades.filter(p => p.result === 'WIN');
    const winRateCalc = completedTrades.length > 0 ? (winningTrades.length / completedTrades.length) * 100 : 0;
    const totalPnLCalc = tradesData
      .filter(trade => trade.pnl !== null && trade.pnl !== undefined)
      .reduce((sum, trade) => sum + (trade.pnl || 0), 0);

    setWinRate(winRateCalc);
    setTotalPnL(totalPnLCalc);
  };

  const handleDeleteTrade = async (tradeId: string) => {
    try {
      const { error } = await supabase
        .from('performance_trades')
        .delete()
        .eq('id', tradeId);

      if (error) {
        console.error('Error deleting performance trade:', error);
        toast.error('Failed to delete performance trade');
        return;
      }

      toast.success('Performance trade deleted successfully');
      fetchPerformanceTrades();
    } catch (error) {
      console.error('Error deleting performance trade:', error);
      toast.error('Failed to delete performance trade');
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(value);
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(2)}%`;
  };

  const content = (
    <div className="space-y-6 p-6">
      {/* Header with Add Trade Button */}
      <div className="flex items-center justify-between">
        <div>
          {onBack && (
            <Button variant="ghost" onClick={onBack} className="mb-4 text-foreground hover:text-foreground">
              ← Back to Dashboard
            </Button>
          )}
          <h2 className="text-3xl font-bold bg-gradient-to-r from-trading-accent to-trading-profit bg-clip-text text-transparent">
            Performance Analysis by Swing Leo FY
          </h2>
          <p className="text-muted-foreground mt-1">Advanced trading performance analytics</p>
        </div>
        <Button 
          onClick={() => setShowAddTrade(true)}
          className="bg-trading-profit hover:bg-trading-profit/90 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Performance Trade
        </Button>
      </div>

      {/* Timeframe Selector */}
      <div className="flex items-center gap-4">
        <label className="text-sm font-medium text-foreground">Time Period:</label>
        <Select value={timeframe} onValueChange={setTimeframe}>
          <SelectTrigger className="w-48 bg-trading-bg/50 border-trading-accent/20 text-foreground">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-trading-card border-trading-accent/20">
            <SelectItem value="weekly" className="text-foreground hover:bg-trading-accent/20">Last 7 Days</SelectItem>
            <SelectItem value="15days" className="text-foreground hover:bg-trading-accent/20">Last 15 Days</SelectItem>
            <SelectItem value="1month" className="text-foreground hover:bg-trading-accent/20">Last 1 Month</SelectItem>
            <SelectItem value="2months" className="text-foreground hover:bg-trading-accent/20">Last 2 Months</SelectItem>
            <SelectItem value="6months" className="text-foreground hover:bg-trading-accent/20">Last 6 Months</SelectItem>
            <SelectItem value="1year" className="text-foreground hover:bg-trading-accent/20">Last 1 Year</SelectItem>
            <SelectItem value="5years" className="text-foreground hover:bg-trading-accent/20">Last 5 Years</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Performance Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-trading-card/50 to-trading-card/30 border-trading-accent/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-foreground">Win Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-500" />
              <span className="text-2xl font-bold text-foreground">{formatPercentage(winRate)}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-trading-card/50 to-trading-card/30 border-trading-accent/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-foreground">Total P&L</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {totalPnL >= 0 ? (
                <TrendingUp className="w-4 h-4 text-green-500" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-500" />
              )}
              <span className={`text-2xl font-bold ${totalPnL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {formatCurrency(totalPnL)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-trading-card/50 to-trading-card/30 border-trading-accent/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-foreground">Total Trades</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-500" />
              <span className="text-2xl font-bold text-foreground">{performanceData.length}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Table */}
      <Card className="bg-gradient-to-r from-trading-card/50 to-trading-card/30 border-trading-accent/20">
        <CardHeader>
          <CardTitle className="text-foreground">Detailed Performance</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading performance data...</p>
            </div>
          ) : performanceData.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No performance trades found for selected timeframe</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-trading-accent/20">
                    <TableHead className="text-muted-foreground">S.No</TableHead>
                    <TableHead className="text-muted-foreground">Stock Name</TableHead>
                    <TableHead className="text-muted-foreground">Entry Price</TableHead>
                    <TableHead className="text-muted-foreground">Entry Date</TableHead>
                    <TableHead className="text-muted-foreground">Result</TableHead>
                    <TableHead className="text-muted-foreground">Win/Loss %</TableHead>
                    <TableHead className="text-muted-foreground">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {performanceData.map((trade) => (
                    <TableRow key={trade.sno} className="border-trading-accent/20 hover:bg-trading-accent/5">
                      <TableCell className="text-foreground">{trade.sno}</TableCell>
                      <TableCell className="font-medium text-foreground">{trade.symbol}</TableCell>
                      <TableCell className="text-foreground">{formatCurrency(trade.entryPrice)}</TableCell>
                      <TableCell className="text-foreground">{trade.entryDate}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={
                            trade.result === 'WIN' ? 'default' : 
                            trade.result === 'LOSS' ? 'destructive' : 
                            'secondary'
                          }
                          className="text-foreground"
                        >
                          {trade.result}
                        </Badge>
                      </TableCell>
                      <TableCell className={
                        trade.result === 'WIN' ? 'text-green-500 font-semibold' : 
                        trade.result === 'LOSS' ? 'text-red-500 font-semibold' : 
                        'text-muted-foreground'
                      }>
                        {trade.result === 'PENDING' ? '-' : formatPercentage(trade.percentage)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-muted-foreground hover:text-foreground hover:bg-trading-accent/20 p-1"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleDeleteTrade(trade.id)}
                            className="text-trading-loss hover:text-trading-loss hover:bg-trading-loss/20 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <AddPerformanceTradeDialog 
        open={showAddTrade} 
        onOpenChange={setShowAddTrade}
        onTradeAdded={() => {
          fetchPerformanceTrades();
          setShowAddTrade(false);
        }}
      />
    </div>
  );

  // If used as a dialog
  if (open && onOpenChange) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto bg-trading-card border-trading-accent/20">
          <DialogHeader className="relative">
            <DialogTitle className="flex items-center gap-2 text-foreground pr-8">
              <BarChart3 className="w-5 h-5" />
              Performance Analysis by Swing Leo FY
            </DialogTitle>
            <Button
              onClick={handleClose}
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </Button>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    );
  }

  // If used as a standalone component
  return <div className="max-w-7xl mx-auto">{content}</div>;
};
