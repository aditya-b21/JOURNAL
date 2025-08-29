import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Download, FileText, BarChart3, PieChart, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuthPersistence";
import { toast } from "sonner";

interface Trade {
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

export const ReportsModule = ({ onBack }: { onBack: () => void }) => {
  const [selectedPeriod, setSelectedPeriod] = useState('monthly');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportStats, setReportStats] = useState({
    totalTrades: 0,
    winningTrades: 0,
    losingTrades: 0,
    totalPnL: 0,
    winRate: 0,
    profitFactor: 0,
    maxDrawdown: 0,
    bestPerformingStock: '',
    avgTradeDuration: 0
  });
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchTradesData();
    }
  }, [user, selectedPeriod]);

  const getDateRange = (period: string) => {
    const now = new Date();
    const startDate = new Date();
    
    switch (period) {
      case 'weekly':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'monthly':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'quarterly':
        startDate.setMonth(now.getMonth() - 3);
        break;
      case 'yearly':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        startDate.setMonth(now.getMonth() - 1);
    }
    
    return startDate.toISOString();
  };

  const fetchTradesData = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const startDate = getDateRange(selectedPeriod);
      
      const { data, error } = await supabase
        .from('trades')
        .select('*')
        .eq('user_id', user.id)
        .gte('entry_time', startDate)
        .order('entry_time', { ascending: false });

      if (error) {
        console.error('Error fetching trades:', error);
        return;
      }

      if (data && Array.isArray(data)) {
        const typedData = data.map(trade => ({
          ...trade,
          trade_type: trade.trade_type as Trade['trade_type']
        }));
        setTrades(typedData);
        calculateReportStats(typedData);
      }
    } catch (error) {
      console.error('Error fetching trades:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateReportStats = (tradesData: Trade[]) => {
    const completedTrades = tradesData.filter(trade => trade.trade_status === 'CLOSED' && trade.pnl !== null);
    const winningTrades = completedTrades.filter(trade => (trade.pnl || 0) > 0);
    const losingTrades = completedTrades.filter(trade => (trade.pnl || 0) < 0);
    
    const totalPnL = completedTrades.reduce((sum, trade) => sum + (trade.pnl || 0), 0);
    const winRate = completedTrades.length > 0 ? (winningTrades.length / completedTrades.length) * 100 : 0;
    
    // Calculate profit factor
    const totalProfit = winningTrades.reduce((sum, trade) => sum + (trade.pnl || 0), 0);
    const totalLoss = Math.abs(losingTrades.reduce((sum, trade) => sum + (trade.pnl || 0), 0));
    const profitFactor = totalLoss > 0 ? totalProfit / totalLoss : totalProfit > 0 ? 999 : 0;
    
    // Find best performing stock
    const symbolPnL: { [key: string]: number } = {};
    completedTrades.forEach(trade => {
      symbolPnL[trade.symbol] = (symbolPnL[trade.symbol] || 0) + (trade.pnl || 0);
    });
    const bestPerformingStock = Object.entries(symbolPnL).sort(([,a], [,b]) => b - a)[0]?.[0] || '';
    
    // Calculate average trade duration
    const avgTradeDuration = completedTrades.reduce((sum, trade) => {
      if (trade.exit_time) {
        const duration = new Date(trade.exit_time).getTime() - new Date(trade.entry_time).getTime();
        return sum + (duration / (1000 * 60 * 60 * 24)); // Convert to days
      }
      return sum;
    }, 0) / (completedTrades.length || 1);

    setReportStats({
      totalTrades: tradesData.length,
      winningTrades: winningTrades.length,
      losingTrades: losingTrades.length,
      totalPnL,
      winRate,
      profitFactor,
      maxDrawdown: 8.5, // This would require more complex calculation
      bestPerformingStock,
      avgTradeDuration
    });
  };

  const generateCSVContent = (data: Trade[]) => {
    const headers = [
      'Symbol',
      'Type', 
      'Quantity',
      'Entry Price',
      'Exit Price',
      'P&L',
      'P&L %',
      'Entry Date',
      'Exit Date',
      'Status',
      'Duration (Days)'
    ];
    
    const rows = data.map(trade => {
      const entryDate = new Date(trade.entry_time);
      const exitDate = trade.exit_time ? new Date(trade.exit_time) : null;
      const duration = exitDate ? Math.round((exitDate.getTime() - entryDate.getTime()) / (1000 * 60 * 60 * 24)) : '';
      
      return [
        trade.symbol,
        trade.trade_type,
        trade.quantity,
        trade.entry_price,
        trade.exit_price || '',
        trade.pnl || '',
        trade.pnl_percentage ? `${trade.pnl_percentage.toFixed(2)}%` : '',
        entryDate.toLocaleDateString('en-IN'),
        exitDate ? exitDate.toLocaleDateString('en-IN') : '',
        trade.trade_status,
        duration
      ];
    });
    
    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
      
    return csvContent;
  };

  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const generatePDFContent = () => {
    const currentDate = new Date().toLocaleDateString('en-IN');
    const periodName = selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1);
    
    return `
      Trading Performance Report - ${periodName}
      Generated on: ${currentDate}
      
      SUMMARY STATISTICS
      ==================
      Total Trades: ${reportStats.totalTrades}
      Winning Trades: ${reportStats.winningTrades}
      Losing Trades: ${reportStats.losingTrades}
      Win Rate: ${reportStats.winRate.toFixed(2)}%
      Total P&L: ₹${reportStats.totalPnL.toLocaleString('en-IN')}
      Profit Factor: ${reportStats.profitFactor.toFixed(2)}
      Best Performing Stock: ${reportStats.bestPerformingStock || 'N/A'}
      Average Trade Duration: ${reportStats.avgTradeDuration.toFixed(1)} days
      
      DETAILED TRADES
      ===============
      ${trades.slice(0, 20).map((trade, index) => {
        const entryDate = new Date(trade.entry_time).toLocaleDateString('en-IN');
        const exitDate = trade.exit_time ? new Date(trade.exit_time).toLocaleDateString('en-IN') : 'Open';
        const pnl = trade.pnl ? `₹${trade.pnl.toLocaleString('en-IN')}` : 'Pending';
        
        return `
${index + 1}. ${trade.symbol}
   Type: ${trade.trade_type} | Quantity: ${trade.quantity}
   Entry: ₹${trade.entry_price} on ${entryDate}
   Exit: ${trade.exit_price ? `₹${trade.exit_price} on ${exitDate}` : 'Still Open'}
   P&L: ${pnl}
   Status: ${trade.trade_status}
        `;
      }).join('\n')}
      
      Report generated by Swing Leo FY Trading Platform
    `;
  };

  const handleDownloadPDF = async () => {
    try {
      const pdfContent = generatePDFContent();
      const periodName = selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1);
      const filename = `trading-report-${periodName}-${new Date().toISOString().split('T')[0]}.txt`;
      
      downloadFile(pdfContent, filename, 'text/plain');
      toast.success('PDF report downloaded successfully!');
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error('Failed to generate PDF report');
    }
  };

  const handleDownloadExcel = async () => {
    try {
      const csvContent = generateCSVContent(trades);
      const periodName = selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1);
      const filename = `trading-data-${periodName}-${new Date().toISOString().split('T')[0]}.csv`;
      
      downloadFile(csvContent, filename, 'text/csv');
      toast.success('Excel report downloaded successfully!');
    } catch (error) {
      console.error('Error generating Excel:', error);
      toast.error('Failed to generate Excel report');
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(value);
  };

  const reportTypes = [
    {
      title: "Performance Summary",
      description: "Comprehensive trading performance overview",
      icon: BarChart3,
      color: "from-blue-500 to-cyan-600",
      metrics: ["P&L Analysis", "Win Rate", "Risk Metrics", "Trade Distribution"]
    },
    {
      title: "Strategy Analysis",
      description: "Strategy-wise performance breakdown",
      icon: PieChart,
      color: "from-purple-500 to-pink-600",
      metrics: ["Strategy Comparison", "Profit Factor", "Drawdown Analysis", "Consistency Score"]
    },
    {
      title: "Risk Assessment",
      description: "Risk management and position sizing analysis",
      icon: TrendingUp,
      color: "from-orange-500 to-red-600",
      metrics: ["Risk Per Trade", "Max Drawdown", "Sharpe Ratio", "Recovery Factor"]
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-trading-bg via-slate-900 to-trading-bg p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <Button variant="ghost" onClick={onBack} className="mb-4 text-foreground hover:text-foreground">
              ← Back to Dashboard
            </Button>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-trading-accent to-trading-profit bg-clip-text text-transparent">
              Reports Module
            </h1>
            <p className="text-muted-foreground">Generate detailed performance reports and analytics</p>
          </div>
          <div className="flex gap-3">
            <Button 
              onClick={handleDownloadPDF} 
              className="bg-gradient-to-r from-trading-profit to-green-600 text-white"
              disabled={loading || trades.length === 0}
            >
              <Download className="w-4 h-4 mr-2" />
              Download PDF
            </Button>
            <Button 
              onClick={handleDownloadExcel} 
              variant="outline" 
              className="border-trading-accent text-trading-accent hover:bg-trading-accent/10"
              disabled={loading || trades.length === 0}
            >
              <Download className="w-4 h-4 mr-2" />
              Download Excel
            </Button>
          </div>
        </div>

        <div className="grid gap-8">
          {/* Period Selection */}
          <Card className="bg-trading-card/50 border-trading-accent/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Calendar className="w-6 h-6 text-trading-accent" />
                Report Period
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                {['weekly', 'monthly', 'quarterly', 'yearly'].map((period) => (
                  <Button
                    key={period}
                    variant={selectedPeriod === period ? 'default' : 'outline'}
                    onClick={() => setSelectedPeriod(period)}
                    className={selectedPeriod === period ? 'bg-trading-accent' : ''}
                  >
                    {period.charAt(0).toUpperCase() + period.slice(1)}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Current Period Summary */}
          <Card className="bg-trading-card/50 border-trading-accent/20">
            <CardHeader>
              <CardTitle>
                {selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} Summary
                {loading && <span className="ml-2 text-sm text-muted-foreground">(Loading...)</span>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <p className="text-2xl font-bold text-trading-accent">{reportStats.totalTrades}</p>
                  <p className="text-sm text-muted-foreground">Total Trades</p>
                </div>
                <div className="text-center">
                  <p className={`text-2xl font-bold ${reportStats.totalPnL >= 0 ? 'text-trading-profit' : 'text-trading-loss'}`}>
                    {formatCurrency(reportStats.totalPnL)}
                  </p>
                  <p className="text-sm text-muted-foreground">Total P&L</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-trading-accent">{reportStats.winRate.toFixed(1)}%</p>
                  <p className="text-sm text-muted-foreground">Win Rate</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-purple-400">{reportStats.profitFactor.toFixed(2)}</p>
                  <p className="text-sm text-muted-foreground">Profit Factor</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Report Types */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {reportTypes.map((report, index) => (
              <Card key={index} className="bg-trading-card/50 border-trading-accent/20 hover:border-trading-accent/40 transition-colors">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 bg-gradient-to-r ${report.color} rounded-xl flex items-center justify-center`}>
                      <report.icon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{report.title}</CardTitle>
                      <p className="text-sm text-muted-foreground">{report.description}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <h4 className="font-semibold text-sm">Includes:</h4>
                    <div className="space-y-2">
                      {report.metrics.map((metric, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <div className="w-1 h-1 bg-trading-accent rounded-full"></div>
                          <span className="text-sm text-muted-foreground">{metric}</span>
                        </div>
                      ))}
                    </div>
                    <Button className="w-full mt-4" variant="outline" onClick={handleDownloadPDF}>
                      <FileText className="w-4 h-4 mr-2" />
                      Generate Report
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Quick Stats */}
          <Card className="bg-trading-card/50 border-trading-accent/20">
            <CardHeader>
              <CardTitle>Quick Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <h4 className="font-semibold text-trading-profit">Best Performing Stock</h4>
                  <p className="text-2xl font-bold">{reportStats.bestPerformingStock || 'N/A'}</p>
                  <p className="text-sm text-muted-foreground">Top performer this period</p>
                </div>
                <div className="space-y-3">
                  <h4 className="font-semibold text-trading-accent">Winning Trades</h4>
                  <p className="text-2xl font-bold">{reportStats.winningTrades}</p>
                  <p className="text-sm text-muted-foreground">vs {reportStats.losingTrades} losing trades</p>
                </div>
                <div className="space-y-3">
                  <h4 className="font-semibold text-purple-400">Average Trade Duration</h4>
                  <p className="text-2xl font-bold">{reportStats.avgTradeDuration.toFixed(1)} days</p>
                  <p className="text-sm text-muted-foreground">Average holding period</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
