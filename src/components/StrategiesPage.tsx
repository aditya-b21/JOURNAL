
import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Target, Percent } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { AddStrategyDialog } from "./AddStrategyDialog";

interface Strategy {
  id: string;
  name: string;
  description?: string;
  risk_percentage?: number;
  max_positions?: number;
  is_active: boolean;
  created_at: string;
}

export const StrategiesPage = () => {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const { user } = useAuth();

  const fetchStrategies = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('trading_strategies')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching strategies:', error);
        toast.error('Failed to fetch strategies');
      } else {
        setStrategies(data || []);
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to fetch strategies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStrategies();
  }, [user]);

  if (loading) {
    return <div className="p-6">Loading strategies...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Trading Strategies</h1>
          <p className="text-muted-foreground">Manage your trading strategies and rules</p>
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Strategy
        </Button>
      </div>

      {strategies.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <Target className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-4">No strategies found. Create your first trading strategy!</p>
            <Button onClick={() => setShowAddDialog(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Strategy
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {strategies.map((strategy) => (
            <Card key={strategy.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{strategy.name}</CardTitle>
                  <Badge variant={strategy.is_active ? 'default' : 'secondary'}>
                    {strategy.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                {strategy.description && (
                  <p className="text-sm text-muted-foreground">{strategy.description}</p>
                )}
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {strategy.risk_percentage && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Percent className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">Risk per trade</span>
                      </div>
                      <span className="font-medium">{strategy.risk_percentage}%</span>
                    </div>
                  )}
                  {strategy.max_positions && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Target className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">Max positions</span>
                      </div>
                      <span className="font-medium">{strategy.max_positions}</span>
                    </div>
                  )}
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
      )}

      <AddStrategyDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onStrategyAdded={fetchStrategies}
      />
    </div>
  );
};
