
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuthPersistence";
import { toast } from "sonner";
import { X } from "lucide-react";

interface AddPerformanceTradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTradeAdded?: () => void;
}

export const AddPerformanceTradeDialog = ({ open, onOpenChange, onTradeAdded }: AddPerformanceTradeDialogProps) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    symbol: "",
    tradeType: "BUY" as "BUY" | "SELL",
    quantity: "",
    entryPrice: "",
    exitPrice: "",
    entryDate: "",
    exitDate: "",
    notes: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSubmitting(true);
    try {
      const entryTime = new Date(formData.entryDate).toISOString();
      const exitTime = formData.exitDate ? new Date(formData.exitDate).toISOString() : null;
      
      // Calculate P&L if exit price is provided
      let pnl = null;
      let pnlPercentage = null;
      let tradeStatus = "OPEN";
      
      if (formData.exitPrice) {
        const entryValue = parseFloat(formData.entryPrice) * parseInt(formData.quantity);
        const exitValue = parseFloat(formData.exitPrice) * parseInt(formData.quantity);
        
        if (formData.tradeType === "BUY") {
          pnl = exitValue - entryValue;
        } else {
          pnl = entryValue - exitValue;
        }
        
        pnlPercentage = (pnl / entryValue) * 100;
        tradeStatus = "CLOSED";
      }

      const { error } = await supabase.from("performance_trades").insert({
        user_id: user.id,
        symbol: formData.symbol.toUpperCase(),
        trade_type: formData.tradeType,
        quantity: parseInt(formData.quantity),
        entry_price: parseFloat(formData.entryPrice),
        exit_price: formData.exitPrice ? parseFloat(formData.exitPrice) : null,
        entry_time: entryTime,
        exit_time: exitTime,
        pnl,
        pnl_percentage: pnlPercentage,
        trade_status: tradeStatus,
        notes: formData.notes || null
      });

      if (error) {
        console.error("Error adding performance trade:", error);
        toast.error("Failed to add performance trade");
        return;
      }

      toast.success("Performance trade added successfully!");
      onTradeAdded?.();
      handleReset();
    } catch (error) {
      console.error("Error adding performance trade:", error);
      toast.error("Failed to add performance trade");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({
      symbol: "",
      tradeType: "BUY",
      quantity: "",
      entryPrice: "",
      exitPrice: "",
      entryDate: "",
      exitDate: "",
      notes: ""
    });
  };

  const handleClose = () => {
    handleReset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-trading-card border-trading-accent/20">
        <DialogHeader className="relative">
          <DialogTitle className="text-foreground pr-8">Add Performance Trade</DialogTitle>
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
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="symbol" className="text-foreground">Stock Symbol</Label>
              <Input
                id="symbol"
                value={formData.symbol}
                onChange={(e) => setFormData(prev => ({ ...prev, symbol: e.target.value }))}
                placeholder="e.g., RELIANCE"
                required
                className="bg-trading-bg/50 border-trading-accent/20 text-foreground placeholder:text-muted-foreground"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tradeType" className="text-foreground">Trade Type</Label>
              <Select value={formData.tradeType} onValueChange={(value: "BUY" | "SELL") => setFormData(prev => ({ ...prev, tradeType: value }))}>
                <SelectTrigger className="bg-trading-bg/50 border-trading-accent/20 text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-trading-card border-trading-accent/20">
                  <SelectItem value="BUY" className="text-foreground">BUY</SelectItem>
                  <SelectItem value="SELL" className="text-foreground">SELL</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quantity" className="text-foreground">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                value={formData.quantity}
                onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value }))}
                placeholder="e.g., 100"
                required
                className="bg-trading-bg/50 border-trading-accent/20 text-foreground placeholder:text-muted-foreground"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="entryPrice" className="text-foreground">Entry Price (₹)</Label>
              <Input
                id="entryPrice"
                type="number"
                step="0.01"
                value={formData.entryPrice}
                onChange={(e) => setFormData(prev => ({ ...prev, entryPrice: e.target.value }))}
                placeholder="e.g., 2500.50"
                required
                className="bg-trading-bg/50 border-trading-accent/20 text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="exitPrice" className="text-foreground">Exit Price (₹)</Label>
              <Input
                id="exitPrice"
                type="number"
                step="0.01"
                value={formData.exitPrice}
                onChange={(e) => setFormData(prev => ({ ...prev, exitPrice: e.target.value }))}
                placeholder="e.g., 2600.00 (optional)"
                className="bg-trading-bg/50 border-trading-accent/20 text-foreground placeholder:text-muted-foreground"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="entryDate" className="text-foreground">Entry Date</Label>
              <Input
                id="entryDate"
                type="datetime-local"
                value={formData.entryDate}
                onChange={(e) => setFormData(prev => ({ ...prev, entryDate: e.target.value }))}
                required
                className="bg-trading-bg/50 border-trading-accent/20 text-foreground"
              />
            </div>
          </div>

          {formData.exitPrice && (
            <div className="space-y-2">
              <Label htmlFor="exitDate" className="text-foreground">Exit Date</Label>
              <Input
                id="exitDate"
                type="datetime-local"
                value={formData.exitDate}
                onChange={(e) => setFormData(prev => ({ ...prev, exitDate: e.target.value }))}
                className="bg-trading-bg/50 border-trading-accent/20 text-foreground"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="notes" className="text-foreground">Notes (Optional)</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Add any notes about this performance trade..."
              className="bg-trading-bg/50 border-trading-accent/20 text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              className="flex-1 border-trading-accent/20 text-foreground hover:bg-trading-accent/10"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-gradient-to-r from-trading-profit to-green-600 hover:from-trading-profit/90 hover:to-green-600/90 text-white"
            >
              {isSubmitting ? "Adding..." : "Add Performance Trade"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
