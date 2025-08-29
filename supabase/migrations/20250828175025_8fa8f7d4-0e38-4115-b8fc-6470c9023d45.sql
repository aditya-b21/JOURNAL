
-- Create trading rules table
CREATE TABLE public.trading_rules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  rule_type TEXT NOT NULL DEFAULT 'GENERAL',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create trading challenges table
CREATE TABLE public.trading_challenges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  target_value NUMERIC NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('PROFIT_PERCENTAGE', 'WIN_STREAK', 'TRADE_COUNT', 'PROFIT_AMOUNT')),
  duration_days INTEGER NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users NOT NULL,
  participants_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user challenges table
CREATE TABLE public.user_challenges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  challenge_id UUID REFERENCES public.trading_challenges(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users NOT NULL,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  current_progress NUMERIC DEFAULT 0,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies for trading_rules
ALTER TABLE public.trading_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own rules" 
  ON public.trading_rules 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own rules" 
  ON public.trading_rules 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own rules" 
  ON public.trading_rules 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own rules" 
  ON public.trading_rules 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Add RLS policies for trading_challenges
ALTER TABLE public.trading_challenges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active challenges" 
  ON public.trading_challenges 
  FOR SELECT 
  USING (is_active = true);

CREATE POLICY "Users can create challenges" 
  ON public.trading_challenges 
  FOR INSERT 
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own challenges" 
  ON public.trading_challenges 
  FOR UPDATE 
  USING (auth.uid() = created_by);

-- Add RLS policies for user_challenges
ALTER TABLE public.user_challenges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own challenge participations" 
  ON public.user_challenges 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can join challenges" 
  ON public.user_challenges 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own challenge progress" 
  ON public.user_challenges 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can leave challenges" 
  ON public.user_challenges 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX idx_trading_rules_user_id ON public.trading_rules(user_id);
CREATE INDEX idx_trading_challenges_active ON public.trading_challenges(is_active);
CREATE INDEX idx_user_challenges_user_id ON public.user_challenges(user_id);
CREATE INDEX idx_user_challenges_challenge_id ON public.user_challenges(challenge_id);
