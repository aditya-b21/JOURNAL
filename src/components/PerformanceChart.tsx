
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts';

const data = [
  { name: 'Jan', value: 20000 },
  { name: 'Feb', value: 35000 },
  { name: 'Mar', value: 50000 },
  { name: 'Apr', value: 75000 },
  { name: 'May', value: 90000 },
  { name: 'Jun', value: 110000 }
];

export const PerformanceChart = () => {
  return (
    <div className="trading-card">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold">Cumulative P&L</h3>
        <div className="flex space-x-2">
          <button className="px-3 py-1 text-xs bg-trading-accent text-white rounded">W</button>
          <button className="px-3 py-1 text-xs bg-muted text-muted-foreground rounded">M</button>
        </div>
      </div>
      
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
            <XAxis 
              dataKey="name" 
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
            />
            <YAxis 
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
            />
            <Line 
              type="monotone" 
              dataKey="value" 
              stroke="hsl(var(--trading-accent))" 
              strokeWidth={2}
              dot={{ fill: "hsl(var(--trading-accent))" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
