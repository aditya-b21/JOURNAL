
import { useEffect, useState } from "react";
import { TrendingUp, ArrowUpRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface Trade {
  id: string;
  symbol: string;
  trade_type: string;
  entry_price: number;
  exit_price?: number;
  pnl?: number;
  pnl_percentage?: number;
  entry_time: string;
}

export const TopTrades = () => {
  const [topTrades, setTopTrades] = useState<Trade[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    const fetchTopTrades = async () => {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from('trades')
          .select('*')
          .eq('user_id', user.id)
          .eq('trade_status', 'CLOSED')
          .not('pnl', 'is', null)
          .order('pnl', { ascending: false })
          .limit(3);

        if (error) {
          console.error('Error fetching top trades:', error);
        } else {
          setTopTrades(data || []);
        }
      } catch (error) {
        console.error('Error:', error);
      }
    };

    fetchTopTrades();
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
      month: 'short'
    });
  };

  return (
    <div className="trading-card">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Top Trades</h3>
        <button className="text-trading-accent text-sm hover:underline">View All</button>
      </div>
      
      {topTrades.length === 0 ? (
        <div className="text-center py-8">
          <TrendingUp className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No completed trades yet</p>
          <p className="text-xs text-muted-foreground mt-1">Your best trades will appear here</p>
        </div>
      ) : (
        <div className="space-y-4">
          {topTrades.map((trade) => (
            <div key={trade.id} className="p-4 bg-muted/20 rounded-lg">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <div className="font-semibold">{trade.symbol}</div>
                  <div className="text-xs text-muted-foreground">
                    {trade.trade_type} • {formatDate(trade.entry_time)}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Entry: {formatCurrency(trade.entry_price)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="profit-text font-semibold">
                    {trade.pnl ? formatCurrency(trade.pnl) : 'N/A'}
                  </div>
                  {trade.pnl_percentage && (
                    <div className="profit-text text-xs">
                      ({trade.pnl_percentage.toFixed(2)}%)
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground mt-1">
                    Exit: {trade.exit_price ? formatCurrency(trade.exit_price) : 'N/A'}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
