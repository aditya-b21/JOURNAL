
import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, TrendingUp, TrendingDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { AddTradeDialog } from "./AddTradeDialog";

interface Trade {
  id: string;
  symbol: string;
  trade_type: string;
  quantity: number;
  entry_price: number;
  exit_price?: number;
  trade_status: string;
  pnl?: number;
  pnl_percentage?: number;
  entry_time: string;
  exit_time?: string;
  notes?: string;
}

export const TradesPage = () => {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const { user } = useAuth();

  const fetchTrades = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('trades')
        .select('*')
        .eq('user_id', user.id)
        .order('entry_time', { ascending: false });

      if (error) {
        console.error('Error fetching trades:', error);
        toast.error('Failed to fetch trades');
      } else {
        setTrades(data || []);
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to fetch trades');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrades();
  }, [user]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return <div className="p-6">Loading trades...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">My Trades</h1>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Trade
        </Button>
      </div>

      {trades.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground mb-4">No trades found. Add your first trade to get started!</p>
            <Button onClick={() => setShowAddDialog(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Trade
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {trades.map((trade) => (
            <Card key={trade.id}>
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold text-lg">{trade.symbol}</h3>
                    <p className="text-sm text-muted-foreground">
                      {trade.trade_type} • {trade.quantity} shares
                    </p>
                  </div>
                  <Badge variant={trade.trade_status === 'OPEN' ? 'secondary' : trade.trade_status === 'CLOSED' ? 'default' : 'destructive'}>
                    {trade.trade_status}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Entry Price</p>
                    <p className="font-medium">{formatCurrency(trade.entry_price)}</p>
                  </div>
                  {trade.exit_price && (
                    <div>
                      <p className="text-xs text-muted-foreground">Exit Price</p>
                      <p className="font-medium">{formatCurrency(trade.exit_price)}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-xs text-muted-foreground">Entry Time</p>
                    <p className="text-sm">{formatDate(trade.entry_time)}</p>
                  </div>
                  {trade.pnl && (
                    <div>
                      <p className="text-xs text-muted-foreground">P&L</p>
                      <div className="flex items-center space-x-1">
                        {trade.pnl > 0 ? (
                          <TrendingUp className="w-4 h-4 text-green-500" />
                        ) : (
                          <TrendingDown className="w-4 h-4 text-red-500" />
                        )}
                        <span className={`font-medium ${trade.pnl > 0 ? 'text-green-500' : 'text-red-500'}`}>
                          {formatCurrency(trade.pnl)}
                        </span>
                        {trade.pnl_percentage && (
                          <span className={`text-sm ${trade.pnl > 0 ? 'text-green-500' : 'text-red-500'}`}>
                            ({trade.pnl_percentage.toFixed(2)}%)
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {trade.notes && (
                  <div className="mt-3 p-3 bg-muted/30 rounded-lg">
                    <p className="text-sm">{trade.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AddTradeDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onTradeAdded={fetchTrades}
      />
    </div>
  );
};
