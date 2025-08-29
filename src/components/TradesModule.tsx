import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AddTradeDialog } from "@/components/AddTradeDialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuthPersistence";
import { toast } from "sonner";
import { 
  TrendingUp, 
  TrendingDown, 
  Search, 
  Filter, 
  Plus,
  Edit,
  Trash2,
  Calendar,
  DollarSign
} from "lucide-react";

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
  strategy?: string;
  notes?: string;
}

interface TradesModuleProps {
  onBack: () => void;
}

export const TradesModule = ({ onBack }: TradesModuleProps) => {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [filteredTrades, setFilteredTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddTrade, setShowAddTrade] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stats, setStats] = useState({
    totalTrades: 0,
    activeTrades: 0,
    totalPnL: 0,
    winRate: 0
  });
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchTrades();
    }
  }, [user, statusFilter, searchTerm]);

  const fetchTrades = async () => {
    if (!user) return;

    setLoading(true);
    try {
      let query = supabase
        .from('trades')
        .select('*')
        .eq('user_id', user.id)
        .order('entry_time', { ascending: false });

      if (statusFilter !== 'all') {
        query = query.eq('trade_status', statusFilter);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching trades:', error);
        toast.error('Failed to fetch trades');
        return;
      }

      if (data && Array.isArray(data)) {
        const typedData = data.map(trade => ({
          ...trade,
          trade_type: trade.trade_type as Trade['trade_type']
        }));
        setTrades(typedData);
        filterTrades(typedData, searchTerm);
        calculateStats(typedData);
      }
    } catch (error) {
      console.error('Error fetching trades:', error);
      toast.error('Failed to fetch trades');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (tradesData: Trade[]) => {
    const totalTrades = tradesData.length;
    const activeTrades = tradesData.filter(trade => trade.trade_status === 'OPEN').length;
    const closedTrades = tradesData.filter(trade => trade.trade_status === 'CLOSED');
    const totalPnL = closedTrades.reduce((sum, trade) => sum + (trade.pnl || 0), 0);
    const winningTrades = closedTrades.filter(trade => (trade.pnl || 0) > 0).length;
    const winRate = closedTrades.length > 0 ? (winningTrades / closedTrades.length) * 100 : 0;

    setStats({
      totalTrades,
      activeTrades,
      totalPnL,
      winRate
    });
  };

  const filterTrades = (tradesData: Trade[], searchTerm: string) => {
    if (searchTerm) {
      const filtered = tradesData.filter(trade =>
        trade.symbol.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredTrades(filtered);
    } else {
      setFilteredTrades(tradesData);
    }
  };

  useEffect(() => {
    filterTrades(trades, searchTerm);
  }, [trades, searchTerm]);

  const handleDeleteTrade = async (tradeId: string) => {
    try {
      const { error } = await supabase
        .from('trades')
        .delete()
        .eq('id', tradeId);

      if (error) {
        console.error('Error deleting trade:', error);
        toast.error('Failed to delete trade');
        return;
      }

      toast.success('Trade deleted successfully');
      fetchTrades(); // Refresh trades after deletion
    } catch (error) {
      console.error('Error deleting trade:', error);
      toast.error('Failed to delete trade');
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(value);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-trading-bg via-slate-900 to-trading-bg">
      {/* Header */}
      <div className="bg-gradient-to-r from-trading-card/90 to-trading-card/70 backdrop-blur-sm border-b border-trading-accent/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                onClick={onBack}
                className="hover:bg-trading-accent/20 text-foreground"
              >
                ← Back to Dashboard
              </Button>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-trading-accent to-trading-profit bg-clip-text text-transparent">
                  Trades Management
                </h1>
                <p className="text-sm text-muted-foreground">Track and manage your trading positions</p>
              </div>
            </div>
            
            <Button 
              onClick={() => setShowAddTrade(true)}
              className="bg-gradient-to-r from-trading-profit to-green-600 hover:from-trading-profit/90 hover:to-green-600/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add New Trade
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-gradient-to-br from-trading-card/50 to-trading-card/30 border-trading-accent/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total Trades</p>
                  <p className="text-2xl font-bold text-foreground">{stats.totalTrades}</p>
                </div>
                <TrendingUp className="w-8 h-8 text-trading-accent" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-trading-card/50 to-trading-card/30 border-trading-accent/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Active Trades</p>
                  <p className="text-2xl font-bold text-foreground">{stats.activeTrades}</p>
                </div>
                <Calendar className="w-8 h-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-trading-card/50 to-trading-card/30 border-trading-accent/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total P&L</p>
                  <p className={`text-2xl font-bold ${stats.totalPnL >= 0 ? 'text-trading-profit' : 'text-trading-loss'}`}>
                    ₹{Math.abs(stats.totalPnL).toLocaleString('en-IN')}
                  </p>
                </div>
                {stats.totalPnL >= 0 ? 
                  <TrendingUp className="w-8 h-8 text-trading-profit" /> : 
                  <TrendingDown className="w-8 h-8 text-trading-loss" />
                }
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-trading-card/50 to-trading-card/30 border-trading-accent/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Win Rate</p>
                  <p className="text-2xl font-bold text-trading-accent">{stats.winRate.toFixed(1)}%</p>
                </div>
                <DollarSign className="w-8 h-8 text-trading-accent" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card className="bg-gradient-to-r from-trading-card/50 to-trading-card/30 border-trading-accent/20">
          <CardHeader>
            <CardTitle className="text-foreground">Trade History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search by symbol..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-trading-bg/50 border-trading-accent/20 text-foreground placeholder:text-muted-foreground"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-muted-foreground" />
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-48 bg-trading-bg/50 border-trading-accent/20 text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-trading-card border-trading-accent/20">
                    <SelectItem value="all" className="text-foreground hover:bg-trading-accent/20">All Trades</SelectItem>
                    <SelectItem value="OPEN" className="text-foreground hover:bg-trading-accent/20">Open Trades</SelectItem>
                    <SelectItem value="CLOSED" className="text-foreground hover:bg-trading-accent/20">Closed Trades</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="w-8 h-8 border-4 border-trading-accent/30 border-t-trading-accent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading trades...</p>
              </div>
            ) : filteredTrades.length === 0 ? (
              <div className="text-center py-12">
                <TrendingUp className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No trades found</h3>
                <p className="text-muted-foreground mb-4">Start by adding your first trade</p>
                <Button 
                  onClick={() => setShowAddTrade(true)}
                  className="bg-gradient-to-r from-trading-profit to-green-600 hover:from-trading-profit/90 hover:to-green-600/90"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Trade
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-trading-accent/20">
                      <TableHead className="text-muted-foreground">Symbol</TableHead>
                      <TableHead className="text-muted-foreground">Type</TableHead>
                      <TableHead className="text-muted-foreground">Quantity</TableHead>
                      <TableHead className="text-muted-foreground">Entry Price</TableHead>
                      <TableHead className="text-muted-foreground">Exit Price</TableHead>
                      <TableHead className="text-muted-foreground">P&L</TableHead>
                      <TableHead className="text-muted-foreground">Status</TableHead>
                      <TableHead className="text-muted-foreground">Entry Time</TableHead>
                      <TableHead className="text-muted-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTrades.map((trade) => (
                      <TableRow key={trade.id} className="border-trading-accent/20 hover:bg-trading-accent/5">
                        <TableCell className="font-medium text-foreground">{trade.symbol}</TableCell>
                        <TableCell>
                          <Badge variant={trade.trade_type === 'BUY' ? 'default' : 'secondary'} className="text-foreground">
                            {trade.trade_type}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-foreground">{trade.quantity}</TableCell>
                        <TableCell className="text-foreground">{formatCurrency(trade.entry_price)}</TableCell>
                        <TableCell className="text-foreground">
                          {trade.exit_price ? formatCurrency(trade.exit_price) : '-'}
                        </TableCell>
                        <TableCell className={
                          trade.pnl 
                            ? trade.pnl > 0 
                              ? 'text-trading-profit font-semibold' 
                              : 'text-trading-loss font-semibold'
                            : 'text-muted-foreground'
                        }>
                          {trade.pnl ? formatCurrency(trade.pnl) : '-'}
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={trade.trade_status === 'OPEN' ? 'outline' : 'secondary'}
                            className="text-foreground"
                          >
                            {trade.trade_status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-foreground">
                          {new Date(trade.entry_time).toLocaleDateString('en-IN')}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="text-muted-foreground hover:text-foreground hover:bg-trading-accent/20"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => handleDeleteTrade(trade.id)}
                              className="text-trading-loss hover:text-trading-loss hover:bg-trading-loss/20"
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
      </div>

      <AddTradeDialog 
        open={showAddTrade} 
        onOpenChange={setShowAddTrade}
        onTradeAdded={() => {
          fetchTrades();
          setShowAddTrade(false);
        }}
      />
    </div>
  );
};
