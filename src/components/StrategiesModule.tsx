
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Target, TrendingUp, Activity, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuthPersistence";
import { toast } from "sonner";
import { 
  PieChart, Pie, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell
} from 'recharts';

interface Strategy {
  id: string;
  name: string;
  description?: string;
  risk_percentage?: number;
  max_positions?: number;
  is_active: boolean;
  created_at: string;
}

export const StrategiesModule = ({ onBack }: { onBack: () => void }) => {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    risk_percentage: '',
    max_positions: ''
  });
  const { user } = useAuth();
  const [strategyPerformance, setStrategyPerformance] = useState<any[]>([]);
  const [pieChartData, setPieChartData] = useState<any[]>([]);

  useEffect(() => {
    fetchStrategies();
    fetchStrategyPerformance();
  }, [user]);

  const fetchStrategies = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('trading_strategies')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStrategies(data || []);
    } catch (error) {
      console.error('Error fetching strategies:', error);
      toast.error('Failed to fetch strategies');
    } finally {
      setLoading(false);
    }
  };

  const fetchStrategyPerformance = async () => {
    if (!user) return;
    try {
      const { data: trades, error } = await supabase
        .from('trades')
        .select(`
          pnl,
          strategy_id,
          trading_strategies ( name )
        `)
        .eq('user_id', user.id);

      if (error) {
        console.error('Error fetching trade performance:', error);
        toast.error('Failed to fetch trade performance');
        return;
      }

      if (trades) {
        const performanceMap = new Map();
        const tradeCountMap = new Map();
        let totalTrades = 0;

        trades.forEach(trade => {
          const strategyName = trade.trading_strategies?.name || 'Uncategorized';
          const pnl = trade.pnl || 0;

          performanceMap.set(strategyName, (performanceMap.get(strategyName) || 0) + pnl);
          tradeCountMap.set(strategyName, (tradeCountMap.get(strategyName) || 0) + 1);
          totalTrades++;
        });

        const performanceData = Array.from(performanceMap.entries()).map(([name, pnl]) => ({
          name,
          pnl,
          trades: tradeCountMap.get(name) || 0
        }));
        setStrategyPerformance(performanceData);

        const pieData = Array.from(tradeCountMap.entries()).map(([name, value]) => ({
          name,
          value,
          percentage: (value / totalTrades) * 100
        }));
        setPieChartData(pieData);
      }
    } catch (error) {
      console.error('Error fetching strategy performance:', error);
      toast.error('Failed to fetch strategy performance');
    }
  };

  const handleAddStrategy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const strategyData = {
        user_id: user.id,
        name: formData.name,
        description: formData.description || null,
        risk_percentage: formData.risk_percentage ? parseFloat(formData.risk_percentage) : null,
        max_positions: formData.max_positions ? parseInt(formData.max_positions) : null,
        is_active: true
      };

      const { error } = await supabase.from('trading_strategies').insert([strategyData]);
      
      if (error) throw error;
      
      toast.success('Strategy added successfully!');
      setShowAddDialog(false);
      setFormData({
        name: '',
        description: '',
        risk_percentage: '',
        max_positions: ''
      });
      fetchStrategies();
    } catch (error) {
      console.error('Error adding strategy:', error);
      toast.error('Failed to add strategy');
    }
  };

  const handleDeleteStrategy = async (strategyId: string) => {
    if (!user) return;

    try {
      // First, set strategy_id to null for all trades associated with this strategy
      const { error: updateError } = await supabase
        .from('trades')
        .update({ strategy_id: null })
        .eq('strategy_id', strategyId)
        .eq('user_id', user.id);

      if (updateError) throw updateError;

      // Then, delete the strategy
      const { error: deleteError } = await supabase
        .from('trading_strategies')
        .delete()
        .eq('id', strategyId)
        .eq('user_id', user.id);

      if (deleteError) throw deleteError;

      toast.success('Strategy deleted successfully!');
      fetchStrategies();
      fetchStrategyPerformance(); // Re-fetch performance data after deletion
    } catch (error: any) {
      console.error('Error deleting strategy:', error);
      toast.error(`Failed to delete strategy: ${error.message}`);
    }
  };

  const defaultStrategies = [
    { name: 'Breakout Trading', description: 'Trading breakouts from key support/resistance levels', icon: TrendingUp, color: 'from-blue-500 to-cyan-600' },
    { name: 'Fibonacci Retracements', description: 'Using Fibonacci levels for entry and exit points', icon: Target, color: 'from-purple-500 to-pink-600' },
    { name: 'Trend Following', description: 'Following the primary market trend direction', icon: Activity, color: 'from-green-500 to-teal-600' },
    { name: 'EMA Strategy', description: 'Exponential Moving Average based trading', icon: TrendingUp, color: 'from-orange-500 to-red-600' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-trading-bg via-slate-900 to-trading-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-trading-accent/30 border-t-trading-accent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg text-muted-foreground">Loading strategies...</p>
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
              Strategies Module
            </h1>
            <p className="text-muted-foreground">Track and analyze your trading strategies performance</p>
          </div>
          <Button onClick={() => setShowAddDialog(true)} className="bg-gradient-to-r from-trading-profit to-green-600">
            <Plus className="w-4 h-4 mr-2" />
            Add Strategy
          </Button>
        </div>

        {strategies.length === 0 ? (
          <div className="space-y-8">
            <Card className="bg-trading-card/50 border-trading-accent/20">
              <CardContent className="p-8 text-center">
                <Target className="w-16 h-16 mx-auto mb-4 text-trading-accent" />
                <h3 className="text-xl font-semibold mb-2">No strategies created yet</h3>
                <p className="text-muted-foreground mb-6">Start by creating your first trading strategy</p>
                <Button onClick={() => setShowAddDialog(true)} className="bg-gradient-to-r from-trading-profit to-green-600">
                  Create Your First Strategy
                </Button>
              </CardContent>
            </Card>

            <div>
              <h3 className="text-xl font-semibold mb-4 text-center">Popular Trading Strategies</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {defaultStrategies.map((strategy, index) => (
                  <Card key={index} className="bg-trading-card/30 border-trading-accent/20 hover:border-trading-accent/40 transition-all duration-300 hover:scale-105 cursor-pointer">
                    <CardContent className="p-6 text-center">
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${strategy.color} flex items-center justify-center mx-auto mb-4`}>
                        <strategy.icon className="w-6 h-6 text-white" />
                      </div>
                      <h4 className="font-semibold mb-2">{strategy.name}</h4>
                      <p className="text-sm text-muted-foreground">{strategy.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {strategies.map((strategy) => (
              <Card key={strategy.id} className="bg-trading-card/50 border-trading-accent/20 hover:border-trading-accent/40 transition-colors">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{strategy.name}</CardTitle>
                      <div className="flex items-center gap-2">
                    <Badge variant={strategy.is_active ? 'default' : 'secondary'}>
                      {strategy.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteStrategy(strategy.id)} className="text-muted-foreground hover:text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {strategy.description && (
                      <p className="text-sm text-muted-foreground">{strategy.description}</p>
                    )}
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Risk per Trade:</span>
                      <span>{strategy.risk_percentage ? `${strategy.risk_percentage}%` : 'Not set'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Max Positions:</span>
                      <span>{strategy.max_positions || 'Not set'}</span>
                    </div>
                    <div className="pt-2 border-t">
                      <p className="text-xs text-muted-foreground">
                        Created {new Date(strategy.created_at).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            </div>

            {/* Strategy Performance Charts */}
            {strategyPerformance.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                <Card className="bg-trading-card/50 border-trading-accent/20 p-6">
                  <CardTitle className="text-xl font-bold mb-4">Trades Distribution by Strategy</CardTitle>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        fill="#8884d8"
                        label={({ name, percentage }) => `${name} ${(percentage).toFixed(0)}%`}
                      >
                        {pieChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#A28DFF'][index % 5]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value, name, props) => [`${props.payload.percentage.toFixed(1)}%`, name]} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </Card>

                <Card className="bg-trading-card/50 border-trading-accent/20 p-6">
                  <CardTitle className="text-xl font-bold mb-4">P&L by Strategy</CardTitle>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={strategyPerformance}
                      margin={{
                        top: 5, right: 30, left: 20, bottom: 5,
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                      <XAxis dataKey="name" stroke="#888" />
                      <YAxis stroke="#888" />
                      <Tooltip formatter={(value) => `₹${value.toLocaleString('en-IN')}`} />
                      <Legend />
                      <Bar dataKey="pnl" fill="#82ca9d" />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>
              </div>
            )}
          </div>
        )}
      </div>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Strategy</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddStrategy} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Strategy Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Breakout Trading"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe your strategy..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="risk_percentage">Risk per Trade (%)</Label>
                <Input
                  id="risk_percentage"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={formData.risk_percentage}
                  onChange={(e) => setFormData({ ...formData, risk_percentage: e.target.value })}
                  placeholder="e.g., 2"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="max_positions">Max Positions</Label>
                <Input
                  id="max_positions"
                  type="number"
                  min="1"
                  value={formData.max_positions}
                  onChange={(e) => setFormData({ ...formData, max_positions: e.target.value })}
                  placeholder="e.g., 5"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)}>
                Cancel
              </Button>
              <Button type="submit">Add Strategy</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
