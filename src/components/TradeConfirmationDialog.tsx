
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, AlertCircle, Edit3 } from "lucide-react";
import { DetectedTrade } from './TradeDetectionService';

interface TradeConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  detectedTrades: DetectedTrade[];
  strategies: Array<{ id: string; name: string }>;
  onConfirmTrades: (confirmedTrades: any[]) => void;
}

export const TradeConfirmationDialog = ({ 
  open, 
  onOpenChange, 
  detectedTrades, 
  strategies,
  onConfirmTrades 
}: TradeConfirmationDialogProps) => {
  const [editingTrades, setEditingTrades] = useState<Record<string, any>>({});
  const [selectedTrades, setSelectedTrades] = useState<Set<string>>(new Set());

  const handleTradeEdit = (tradeId: string, field: string, value: any) => {
    setEditingTrades(prev => ({
      ...prev,
      [tradeId]: {
        ...prev[tradeId],
        [field]: value
      }
    }));
  };

  const toggleTradeSelection = (tradeId: string) => {
    setSelectedTrades(prev => {
      const newSet = new Set(prev);
      if (newSet.has(tradeId)) {
        newSet.delete(tradeId);
      } else {
        newSet.add(tradeId);
      }
      return newSet;
    });
  };

  const handleConfirm = () => {
    const confirmedTrades = detectedTrades
      .filter(trade => selectedTrades.has(trade.id))
      .map(trade => ({
        ...trade,
        ...editingTrades[trade.id],
        symbol: (editingTrades[trade.id]?.symbol || trade.symbol).toUpperCase(),
        quantity: parseInt(editingTrades[trade.id]?.quantity || trade.quantity),
        entry_price: parseFloat(editingTrades[trade.id]?.entry_price || trade.entry_price),
        exit_price: editingTrades[trade.id]?.exit_price ? parseFloat(editingTrades[trade.id].exit_price) : trade.exit_price,
        strategy_id: editingTrades[trade.id]?.strategy_id || null,
        notes: editingTrades[trade.id]?.notes || `Auto-detected from ${trade.source}`
      }));

    onConfirmTrades(confirmedTrades);
    onOpenChange(false);
    setSelectedTrades(new Set());
    setEditingTrades({});
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-trading-accent" />
            Confirm Detected Trades ({detectedTrades.length})
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Review and edit the detected trades before adding them to your portfolio. 
            Select the trades you want to import and make any necessary corrections.
          </p>

          {detectedTrades.map((trade) => {
            const editedTrade = editingTrades[trade.id] || {};
            const isSelected = selectedTrades.has(trade.id);
            
            return (
              <Card key={trade.id} className={`border-2 transition-colors ${
                isSelected ? 'border-trading-profit bg-trading-profit/5' : 'border-trading-accent/20'
              }`}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleTradeSelection(trade.id)}
                        className="w-4 h-4 text-trading-profit"
                      />
                      <Badge variant={trade.confidence > 0.9 ? 'default' : 'secondary'}>
                        {Math.round(trade.confidence * 100)}% confidence
                      </Badge>
                      <span className="text-sm text-muted-foreground">{trade.source}</span>
                    </div>
                    <Edit3 className="w-4 h-4 text-muted-foreground" />
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor={`symbol-${trade.id}`}>Symbol</Label>
                      <Input
                        id={`symbol-${trade.id}`}
                        value={editedTrade.symbol || trade.symbol}
                        onChange={(e) => handleTradeEdit(trade.id, 'symbol', e.target.value)}
                        placeholder="Stock symbol"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`type-${trade.id}`}>Type</Label>
                      <Select
                        value={editedTrade.trade_type || trade.trade_type}
                        onValueChange={(value) => handleTradeEdit(trade.id, 'trade_type', value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="BUY">BUY</SelectItem>
                          <SelectItem value="SELL">SELL</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`quantity-${trade.id}`}>Quantity</Label>
                      <Input
                        id={`quantity-${trade.id}`}
                        type="number"
                        value={editedTrade.quantity || trade.quantity}
                        onChange={(e) => handleTradeEdit(trade.id, 'quantity', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`entry-${trade.id}`}>Entry Price</Label>
                      <Input
                        id={`entry-${trade.id}`}
                        type="number"
                        step="0.01"
                        value={editedTrade.entry_price || trade.entry_price}
                        onChange={(e) => handleTradeEdit(trade.id, 'entry_price', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`exit-${trade.id}`}>Exit Price</Label>
                      <Input
                        id={`exit-${trade.id}`}
                        type="number"
                        step="0.01"
                        value={editedTrade.exit_price || trade.exit_price || ''}
                        onChange={(e) => handleTradeEdit(trade.id, 'exit_price', e.target.value)}
                        placeholder="Optional"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`status-${trade.id}`}>Status</Label>
                      <Select
                        value={editedTrade.trade_status || trade.trade_status}
                        onValueChange={(value) => handleTradeEdit(trade.id, 'trade_status', value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="OPEN">OPEN</SelectItem>
                          <SelectItem value="CLOSED">CLOSED</SelectItem>
                          <SelectItem value="CANCELLED">CANCELLED</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`strategy-${trade.id}`}>Strategy</Label>
                      <Select
                        value={editedTrade.strategy_id || ''}
                        onValueChange={(value) => handleTradeEdit(trade.id, 'strategy_id', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select strategy" />
                        </SelectTrigger>
                        <SelectContent>
                          {strategies.map((strategy) => (
                            <SelectItem key={strategy.id} value={strategy.id}>
                              {strategy.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          <div className="flex justify-between items-center pt-4 border-t">
            <div className="text-sm text-muted-foreground">
              {selectedTrades.size} of {detectedTrades.length} trades selected
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleConfirm}
                disabled={selectedTrades.size === 0}
                className="bg-trading-profit hover:bg-trading-profit/90"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Confirm {selectedTrades.size} Trade{selectedTrades.size !== 1 ? 's' : ''}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
