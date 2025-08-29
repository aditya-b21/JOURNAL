
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuthPersistence";
import { toast } from "sonner";
import { CalendarIcon, X } from "lucide-react";

interface AddTradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTradeAdded?: () => void;
}

export const AddTradeDialog = ({ open, onOpenChange, onTradeAdded }: AddTradeDialogProps) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    symbol: "",
    tradeType: "", // Initialize to empty string
    quantity: "",
    entryPrice: "",
    exitPrice: "",
    notes: "",
    tradeStatus: "OPEN",
    strategyId: null, // Change to null initially
  });
  const [strategies, setStrategies] = useState<{
    id: string;
    name: string;
  }[]>([]);

  useEffect(() => {
    if (open && user) {
      fetchStrategies();
    }
  }, [open, user]);

  const fetchStrategies = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('trading_strategies')
        .select('id, name')
        .eq('user_id', user.id);
      if (error) {
        console.error('Error fetching strategies:', error);
        toast.error('Failed to fetch strategies');
      } else {
        setStrategies(data || []);
      }
    } catch (error) {
      console.error('Error fetching strategies:', error);
      toast.error('Failed to fetch strategies');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      // Calculate P&L if both entry and exit prices are provided
      let pnl = null;
      let pnlPercentage = null;
      
      if (formData.exitPrice && formData.entryPrice && formData.quantity) {
        const entryTotal = parseFloat(formData.entryPrice) * parseInt(formData.quantity);
        const exitTotal = parseFloat(formData.exitPrice) * parseInt(formData.quantity);
        
        if (formData.tradeType === 'BUY') {
          pnl = exitTotal - entryTotal;
        } else {
          pnl = entryTotal - exitTotal;
        }
        
        pnlPercentage = (pnl / entryTotal) * 100;
      }

      const { error } = await supabase
        .from('trades')
        .insert([{
          user_id: user.id,
          symbol: formData.symbol.toUpperCase(),
          trade_type: formData.tradeType,
          quantity: parseInt(formData.quantity),
          entry_price: parseFloat(formData.entryPrice),
          exit_price: formData.exitPrice ? parseFloat(formData.exitPrice) : null,
          trade_status: formData.exitPrice ? 'CLOSED' : formData.tradeStatus,
          notes: formData.notes || null,
          strategy_id: formData.strategyId, // Already null or id, no need for || null
          entry_time: new Date().toISOString(),
          pnl, 
          pnl_percentage: pnlPercentage,
        }]);

      if (error) {
        console.error('Error adding trade:', error.message, error.details);
        toast.error(`Failed to add trade: ${error.message}`);
        return;
      }

      toast.success('Trade added successfully!');
      
      // Reset form
      setFormData({
        symbol: "",
        tradeType: "",
        quantity: "",
        entryPrice: "",
        exitPrice: "", 
        notes: "",
        tradeStatus: "OPEN",
        strategyId: null, // Reset to null
      });

      onTradeAdded?.();
      onOpenChange(false);
    } catch (error) {
      console.error('Error adding trade:', error);
      toast.error('Failed to add trade');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-trading-card border-trading-accent/20">
        <DialogHeader>
          <DialogTitle className="text-foreground">Add New Trade</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Fill in the details below to add a new trade to your journal.
          </DialogDescription>
          <DialogClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </DialogClose>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="symbol" className="text-foreground">Symbol *</Label>
              <Input
                id="symbol"
                value={formData.symbol}
                onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                placeholder="e.g., RELIANCE"
                required
                className="bg-trading-bg/50 border-trading-accent/20 text-foreground placeholder:text-muted-foreground"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tradeType" className="text-foreground">Trade Type *</Label>
              <Select value={formData.tradeType} onValueChange={(value) => setFormData({ ...formData, tradeType: value })} required>
                <SelectTrigger className="bg-trading-bg/50 border-trading-accent/20 text-foreground">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent className="bg-trading-card border-trading-accent/20">
                  <SelectItem value="BUY" className="text-foreground hover:bg-trading-accent/20">BUY</SelectItem>
                  <SelectItem value="SELL" className="text-foreground hover:bg-trading-accent/20">SELL</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quantity" className="text-foreground">Quantity *</Label>
              <Input
                id="quantity"
                type="number"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                placeholder="e.g., 100"
                required
                className="bg-trading-bg/50 border-trading-accent/20 text-foreground placeholder:text-muted-foreground"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="entryPrice" className="text-foreground">Entry Price *</Label>
              <Input
                id="entryPrice"
                type="number"
                step="0.01"
                value={formData.entryPrice}
                onChange={(e) => setFormData({ ...formData, entryPrice: e.target.value })}
                placeholder="e.g., 2500.50"
                required
                className="bg-trading-bg/50 border-trading-accent/20 text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tradeStatus" className="text-foreground">Status</Label>
              <Select value={formData.tradeStatus} onValueChange={(value) => setFormData({ ...formData, tradeStatus: value })}>
                <SelectTrigger className="bg-trading-bg/50 border-trading-accent/20 text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-trading-card border-trading-accent/20">
                  <SelectItem value="OPEN" className="text-foreground hover:bg-trading-accent/20">OPEN</SelectItem>
                  <SelectItem value="CLOSED" className="text-foreground hover:bg-trading-accent/20">CLOSED</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Exit Price Field */}
            <div className="space-y-2">
              <Label htmlFor="exitPrice" className="text-foreground">Exit Price</Label>
              <Input
                id="exitPrice"
                type="number"
                step="0.01"
                value={formData.exitPrice}
                onChange={(e) => setFormData({ ...formData, exitPrice: e.target.value })}
                placeholder="e.g., 2600.75"
                className="bg-trading-bg/50 border-trading-accent/20 text-foreground placeholder:text-muted-foreground"
              />
            </div>
            
            {/* New Strategies Field */}
            <div className="space-y-2">
              <Label htmlFor="strategy" className="text-foreground">Strategy</Label>
              <Select value={formData.strategyId || ""} onValueChange={(value) => setFormData({ ...formData, strategyId: value || null })}>
                <SelectTrigger className="bg-trading-bg/50 border-trading-accent/20 text-foreground">
                  <SelectValue placeholder="Select strategy" />
                </SelectTrigger>
                <SelectContent className="bg-trading-card border-trading-accent/20">
                  {strategies.length === 0 ? (
                    <SelectItem value="no-strategies" disabled>
                      No strategies found
                    </SelectItem>
                  ) : (
                    strategies.map((strategy) => (
                      <SelectItem key={strategy.id} value={strategy.id} className="text-foreground hover:bg-trading-accent/20">
                        {strategy.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes" className="text-foreground">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Add any notes about this trade..."
              className="bg-trading-bg/50 border-trading-accent/20 text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div className="flex justify-end space-x-4 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={loading}
              className="bg-gradient-to-r from-trading-profit to-green-600 hover:from-trading-profit/90 hover:to-green-600/90"
            >
              {loading ? 'Adding...' : 'Add Trade'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
