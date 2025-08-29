import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle, XCircle, AlertTriangle, BookOpen, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuthPersistence";
import { toast } from "sonner";

interface Rule {
  id: string;
  title: string;
  description: string;
  rule_type: 'ENTRY' | 'EXIT' | 'RISK_MANAGEMENT' | 'GENERAL';
  is_active: boolean;
}

export const RulesAndMistakesModule = ({ onBack }: { onBack: () => void }) => {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    rule_type: 'GENERAL' as Rule['rule_type']
  });
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchRules();
    }
  }, [user]);

  const fetchRules = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('trading_rules')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching rules:', error);
        setRules([]);
        return;
      }
      
      if (data && Array.isArray(data)) {
        // Type assertion to ensure rule_type matches our expected union type
        const typedData = data.map(rule => ({
          ...rule,
          rule_type: rule.rule_type as Rule['rule_type']
        }));
        setRules(typedData);
      } else {
        setRules([]);
      }
    } catch (error) {
      console.error('Error fetching rules:', error);
      setRules([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { error } = await supabase.from('trading_rules').insert([{
        ...formData,
        user_id: user.id,
        is_active: true
      }]);

      if (error) throw error;

      toast.success('Rule added successfully!');
      setShowAddDialog(false);
      setFormData({
        title: '',
        description: '',
        rule_type: 'GENERAL'
      });
      fetchRules();
    } catch (error) {
      console.error('Error adding rule:', error);
      toast.error('Failed to add rule');
    }
  };

  const handleToggleRule = async (ruleId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('trading_rules')
        .update({ is_active: !currentStatus })
        .eq('id', ruleId);

      if (error) throw error;

      toast.success(`Rule ${!currentStatus ? 'activated' : 'deactivated'}!`);
      fetchRules();
    } catch (error) {
      console.error('Error toggling rule:', error);
      toast.error('Failed to update rule');
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    try {
      const { error } = await supabase
        .from('trading_rules')
        .delete()
        .eq('id', ruleId);

      if (error) throw error;

      toast.success('Rule deleted successfully!');
      fetchRules();
    } catch (error) {
      console.error('Error deleting rule:', error);
      toast.error('Failed to delete rule');
    }
  };

  const getRuleIcon = (ruleType: Rule['rule_type']) => {
    switch (ruleType) {
      case 'ENTRY':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'EXIT':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'RISK_MANAGEMENT':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      default:
        return <BookOpen className="w-5 h-5 text-blue-500" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-trading-bg via-slate-900 to-trading-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-trading-accent/30 border-t-trading-accent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg text-muted-foreground">Loading rules...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-trading-bg via-slate-900 to-trading-bg p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <Button variant="ghost" onClick={onBack} className="mb-4">
              ← Back to Dashboard
            </Button>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-trading-accent to-trading-profit bg-clip-text text-transparent">
              Trading Rules & Guidelines
            </h1>
            <p className="text-muted-foreground">Define and track your trading rules to maintain discipline</p>
          </div>
          <Button onClick={() => setShowAddDialog(true)} className="bg-gradient-to-r from-trading-profit to-green-600">
            <Plus className="w-4 h-4 mr-2" />
            Add Rule
          </Button>
        </div>

        <div className="space-y-6">
          {rules.length === 0 ? (
            <Card className="bg-trading-card/50 border-trading-accent/20">
              <CardContent className="p-12 text-center">
                <BookOpen className="w-16 h-16 mx-auto mb-4 text-trading-accent" />
                <h3 className="text-xl font-semibold mb-2">No trading rules yet</h3>
                <p className="text-muted-foreground mb-6">Start building your trading discipline by adding your first rule!</p>
                <Button onClick={() => setShowAddDialog(true)} className="bg-gradient-to-r from-trading-profit to-green-600">
                  Add First Rule
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {rules.map((rule) => (
                <Card key={rule.id} className="bg-trading-card/50 border-trading-accent/20">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {getRuleIcon(rule.rule_type)}
                        <div>
                          <CardTitle className="text-lg">{rule.title}</CardTitle>
                          <Badge variant="outline" className="mt-1">
                            {rule.rule_type.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={rule.is_active ? 'default' : 'secondary'}>
                          {rule.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleRule(rule.id, rule.is_active)}
                        >
                          {rule.is_active ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteRule(rule.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{rule.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Add Rule Dialog */}
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Trading Rule</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddRule} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="rule-title">Rule Title *</Label>
                <Input
                  id="rule-title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Never risk more than 2% per trade"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rule-type">Rule Type</Label>
                <select
                  id="rule-type"
                  value={formData.rule_type}
                  onChange={(e) => setFormData({ ...formData, rule_type: e.target.value as Rule['rule_type'] })}
                  className="w-full p-2 border rounded"
                >
                  <option value="GENERAL">General</option>
                  <option value="ENTRY">Entry</option>
                  <option value="EXIT">Exit</option>
                  <option value="RISK_MANAGEMENT">Risk Management</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rule-description">Description</Label>
                <Textarea
                  id="rule-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Detailed description of the rule and why it's important..."
                  rows={4}
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)}>
                  Cancel
                </Button>
                <Button type="submit">Add Rule</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};
