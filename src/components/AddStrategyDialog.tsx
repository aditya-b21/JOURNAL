
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuthPersistence";
import { toast } from "sonner";

interface AddStrategyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStrategyAdded: () => void;
}

export const AddStrategyDialog = ({ open, onOpenChange, onStrategyAdded }: AddStrategyDialogProps) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    risk_percentage: '',
    max_positions: '',
    is_active: true
  });
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      risk_percentage: '',
      max_positions: '',
      is_active: true
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);

    try {
      const strategyData: any = {
        user_id: user.id,
        name: formData.name,
        description: formData.description || null,
        is_active: formData.is_active
      };

      if (formData.risk_percentage) {
        strategyData.risk_percentage = parseFloat(formData.risk_percentage);
      }

      if (formData.max_positions) {
        strategyData.max_positions = parseInt(formData.max_positions);
      }

      const { error } = await supabase
        .from('trading_strategies')
        .insert([strategyData]);

      if (error) {
        console.error('Error adding strategy:', error);
        toast.error('Failed to add strategy');
      } else {
        toast.success('Strategy added successfully!');
        resetForm();
        onOpenChange(false);
        onStrategyAdded();
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to add strategy');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Strategy</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Strategy Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Trend Following"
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

          <div className="flex items-center space-x-2">
            <Switch
              id="is_active"
              checked={formData.is_active}
              onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
            />
            <Label htmlFor="is_active">Active Strategy</Label>
          </div>

          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Adding...' : 'Add Strategy'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
