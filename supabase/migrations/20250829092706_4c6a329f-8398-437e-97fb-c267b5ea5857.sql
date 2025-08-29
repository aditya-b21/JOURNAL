
-- Create performance_trades table for separate performance tracking
CREATE TABLE public.performance_trades (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  symbol TEXT NOT NULL,
  trade_type TEXT NOT NULL CHECK (trade_type IN ('BUY', 'SELL')),
  quantity INTEGER NOT NULL,
  entry_price NUMERIC NOT NULL,
  exit_price NUMERIC,
  entry_time TIMESTAMP WITH TIME ZONE NOT NULL,
  exit_time TIMESTAMP WITH TIME ZONE,
  pnl NUMERIC,
  pnl_percentage NUMERIC,
  trade_status TEXT DEFAULT 'OPEN' CHECK (trade_status IN ('OPEN', 'CLOSED')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create broker_connections table (rename from user_broker_connections for consistency)
CREATE TABLE public.broker_connections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  broker_id UUID REFERENCES public.brokers(id) NOT NULL,
  api_key_encrypted TEXT,
  api_secret_encrypted TEXT,
  access_token TEXT,
  is_active BOOLEAN DEFAULT true,
  connected_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add Row Level Security (RLS) for performance_trades
ALTER TABLE public.performance_trades ENABLE ROW LEVEL SECURITY;

-- RLS policies for performance_trades
CREATE POLICY "Users can view their own performance trades" 
  ON public.performance_trades 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own performance trades" 
  ON public.performance_trades 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own performance trades" 
  ON public.performance_trades 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own performance trades" 
  ON public.performance_trades 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Add Row Level Security (RLS) for broker_connections
ALTER TABLE public.broker_connections ENABLE ROW LEVEL SECURITY;

-- RLS policies for broker_connections
CREATE POLICY "Users can view their own broker connections" 
  ON public.broker_connections 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own broker connections" 
  ON public.broker_connections 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own broker connections" 
  ON public.broker_connections 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own broker connections" 
  ON public.broker_connections 
  FOR DELETE 
  USING (auth.uid() = user_id);
