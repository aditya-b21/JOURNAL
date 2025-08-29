
export const ConfidenceIndex = () => {
  return (
    <div className="trading-card">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold">Confidence Index</h3>
        <span className="text-sm text-muted-foreground">Last 90 Days</span>
      </div>
      
      <div className="mb-4">
        <div className="flex justify-between text-sm mb-2">
          <span className="loss-text">Low</span>
          <span className="profit-text">High</span>
        </div>
        <div className="w-full h-3 bg-gradient-to-r from-red-500 via-yellow-500 to-green-500 rounded-full relative">
          <div className="absolute right-1/4 top-0 w-3 h-3 bg-white rounded-full border-2 border-trading-bg transform -translate-y-px"></div>
        </div>
      </div>
      
      <p className="text-sm text-muted-foreground">
        High Confidence - You are trading well with consistent focus.
      </p>
    </div>
  );
};
