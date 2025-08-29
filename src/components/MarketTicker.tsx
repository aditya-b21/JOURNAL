
export const MarketTicker = () => {
  const stocks = [
    { name: "Nifty Bank", change: "+0.78%" },
    { name: "Nifty 50", change: "+0.79%" },
    { name: "Nifty Realty", change: "+1.75%" },
    { name: "Nifty Auto", change: "+0.91%" },
    { name: "Nifty FMCG", change: "+0.65%" },
  ];

  return (
    <div className="bg-trading-card border border-border rounded-lg p-4">
      <div className="flex items-center justify-between overflow-x-auto">
        <div className="flex space-x-8 min-w-max">
          {stocks.map((stock) => (
            <div key={stock.name} className="flex items-center space-x-2">
              <span className="text-sm font-medium text-foreground">{stock.name}:</span>
              <span className="profit-text text-sm">{stock.change}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
