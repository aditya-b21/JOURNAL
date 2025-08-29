import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Award, Target, TrendingUp, Calendar, Trophy, Flame, Plus, Users, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuthPersistence";
import { toast } from "sonner";

interface Challenge {
  id: string;
  name: string;
  description: string;
  target_value: number;
  target_type: 'PROFIT_PERCENTAGE' | 'WIN_STREAK' | 'TRADE_COUNT' | 'PROFIT_AMOUNT';
  duration_days: number;
  is_active: boolean;
  created_by: string;
  participants_count: number;
  created_at: string;
}

interface UserChallenge {
  id: string;
  challenge_id: string;
  user_id: string;
  joined_at: string;
  current_progress: number;
  is_completed: boolean;
  challenge: Challenge;
}

export const ChallengeModule = ({ onBack }: { onBack: () => void }) => {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [userChallenges, setUserChallenges] = useState<UserChallenge[]>([]);
  const [trades, setTrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    target_value: '',
    target_type: 'PROFIT_PERCENTAGE' as Challenge['target_type'],
    duration_days: ''
  });
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchChallenges();
      fetchUserChallenges();
      fetchTrades();
    }
  }, [user]);

  const fetchChallenges = async () => {
    try {
      const { data, error } = await supabase
        .from('trading_challenges')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching challenges:', error);
        setChallenges([]);
        return;
      }
      
      if (data && Array.isArray(data)) {
        // Type assertion to ensure target_type matches our expected union type
        const typedData = data.map(challenge => ({
          ...challenge,
          target_type: challenge.target_type as Challenge['target_type']
        }));
        setChallenges(typedData);
      } else {
        setChallenges([]);
      }
    } catch (error) {
      console.error('Error fetching challenges:', error);
      setChallenges([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserChallenges = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_challenges')
        .select(`
          *,
          challenge:trading_challenges(*)
        `)
        .eq('user_id', user.id);

      if (error) {
        console.error('Error fetching user challenges:', error);
        setUserChallenges([]);
        return;
      }
      
      if (data && Array.isArray(data)) {
        // Type assertion for nested challenge data
        const typedData = data.map(userChallenge => ({
          ...userChallenge,
          challenge: {
            ...userChallenge.challenge,
            target_type: userChallenge.challenge.target_type as Challenge['target_type']
          }
        }));
        setUserChallenges(typedData);
      } else {
        setUserChallenges([]);
      }
    } catch (error) {
      console.error('Error fetching user challenges:', error);
      setUserChallenges([]);
    }
  };

  const fetchTrades = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('trades')
        .select('*')
        .eq('user_id', user.id);

      if (error) {
        console.error('Error fetching trades:', error);
        setTrades([]);
        return;
      }
      
      setTrades(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching trades:', error);
      setTrades([]);
    }
  };

  const calculateChallengeProgress = (challenge: Challenge, userChallenge?: UserChallenge) => {
    if (!userChallenge) return 0;

    const joinedDate = new Date(userChallenge.joined_at);
    const relevantTrades = trades.filter(trade => 
      new Date(trade.entry_time) >= joinedDate
    );

    switch (challenge.target_type) {
      case 'PROFIT_PERCENTAGE':
        const totalPnl = relevantTrades.reduce((sum, trade) => sum + (trade.pnl || 0), 0);
        const totalInvestment = relevantTrades.reduce((sum, trade) => sum + (trade.entry_price * trade.quantity), 0);
        return totalInvestment > 0 ? (totalPnl / totalInvestment) * 100 : 0;
      
      case 'WIN_STREAK':
        let currentStreak = 0;
        let maxStreak = 0;
        for (const trade of relevantTrades.reverse()) {
          if (trade.pnl > 0) {
            currentStreak++;
            maxStreak = Math.max(maxStreak, currentStreak);
          } else {
            currentStreak = 0;
          }
        }
        return maxStreak;
      
      case 'TRADE_COUNT':
        return relevantTrades.length;
      
      case 'PROFIT_AMOUNT':
        return relevantTrades.reduce((sum, trade) => sum + (trade.pnl || 0), 0);
      
      default:
        return 0;
    }
  };

  const handleCreateChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { error } = await supabase.from('trading_challenges').insert([{
        name: formData.name,
        description: formData.description,
        target_value: parseFloat(formData.target_value),
        target_type: formData.target_type,
        duration_days: parseInt(formData.duration_days),
        created_by: user.id,
        is_active: true
      }]);

      if (error) throw error;

      toast.success('Challenge created successfully!');
      setShowCreateDialog(false);
      setFormData({
        name: '',
        description: '',
        target_value: '',
        target_type: 'PROFIT_PERCENTAGE',
        duration_days: ''
      });
      fetchChallenges();
    } catch (error) {
      console.error('Error creating challenge:', error);
      toast.error('Failed to create challenge');
    }
  };

  const handleJoinChallenge = async (challengeId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase.from('user_challenges').insert([{
        challenge_id: challengeId,
        user_id: user.id,
        current_progress: 0,
        is_completed: false
      }]);

      if (error) throw error;

      toast.success('Successfully joined challenge!');
      fetchUserChallenges();
    } catch (error) {
      console.error('Error joining challenge:', error);
      toast.error('Failed to join challenge');
    }
  };

  const handleUnjoinChallenge = async (userChallengeId: string) => {
    try {
      const { error } = await supabase
        .from('user_challenges')
        .delete()
        .eq('id', userChallengeId);

      if (error) throw error;

      toast.success('Successfully left challenge!');
      fetchUserChallenges();
    } catch (error) {
      console.error('Error leaving challenge:', error);
      toast.error('Failed to leave challenge');
    }
  };

  const isUserInChallenge = (challengeId: string) => {
    return userChallenges.some(uc => uc.challenge_id === challengeId);
  };

  const getUserChallengeData = (challengeId: string) => {
    return userChallenges.find(uc => uc.challenge_id === challengeId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-trading-bg via-slate-900 to-trading-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-trading-accent/30 border-t-trading-accent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg text-muted-foreground">Loading challenges...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-trading-bg via-slate-900 to-trading-bg p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <Button variant="ghost" onClick={onBack} className="mb-4">
              ← Back to Dashboard
            </Button>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-trading-accent to-trading-profit bg-clip-text text-transparent">
              Trading Challenges
            </h1>
            <p className="text-muted-foreground">Create and join trading challenges to improve your skills</p>
          </div>
          <Button onClick={() => setShowCreateDialog(true)} className="bg-gradient-to-r from-trading-profit to-green-600">
            <Plus className="w-4 h-4 mr-2" />
            Create Challenge
          </Button>
        </div>

        <div className="space-y-8">
          {/* Active User Challenges */}
          {userChallenges.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-6">Your Active Challenges</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {userChallenges.map((userChallenge) => {
                  const progress = calculateChallengeProgress(userChallenge.challenge, userChallenge);
                  const progressPercentage = (progress / userChallenge.challenge.target_value) * 100;
                  
                  return (
                    <Card key={userChallenge.id} className="bg-gradient-to-r from-trading-accent/10 to-trading-profit/10 border-trading-accent/20">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle>{userChallenge.challenge.name}</CardTitle>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleUnjoinChallenge(userChallenge.id)}
                          >
                            <LogOut className="w-4 h-4" />
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <p className="text-sm text-muted-foreground">{userChallenge.challenge.description}</p>
                          
                          <div>
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-medium">Progress</span>
                              <span className="text-sm text-muted-foreground">
                                {progress.toFixed(2)}/{userChallenge.challenge.target_value}
                              </span>
                            </div>
                            <Progress value={Math.min(progressPercentage, 100)} className="h-3" />
                          </div>

                          <div className="text-center">
                            <Badge className={progressPercentage >= 100 ? "bg-trading-profit" : "bg-trading-accent"}>
                              {progressPercentage >= 100 ? "Completed!" : `${progressPercentage.toFixed(1)}% Complete`}
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {/* Available Challenges */}
          <div>
            <h2 className="text-xl font-semibold mb-6">Available Challenges</h2>
            {challenges.length === 0 ? (
              <Card className="bg-trading-card/50 border-trading-accent/20">
                <CardContent className="p-12 text-center">
                  <Trophy className="w-16 h-16 mx-auto mb-4 text-trading-accent" />
                  <h3 className="text-xl font-semibold mb-2">No challenges available</h3>
                  <p className="text-muted-foreground mb-6">Be the first to create a trading challenge!</p>
                  <Button onClick={() => setShowCreateDialog(true)} className="bg-gradient-to-r from-trading-profit to-green-600">
                    Create First Challenge
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {challenges.map((challenge) => {
                  const isJoined = isUserInChallenge(challenge.id);
                  const userChallengeData = getUserChallengeData(challenge.id);
                  
                  return (
                    <Card key={challenge.id} className="bg-trading-card/50 border-trading-accent/20 hover:border-trading-accent/40 transition-colors">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">{challenge.name}</CardTitle>
                          <Badge variant={isJoined ? 'default' : 'secondary'}>
                            {isJoined ? 'Joined' : 'Available'}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <p className="text-sm text-muted-foreground">{challenge.description}</p>
                          
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Target:</span>
                            <span>{challenge.target_value} {challenge.target_type.replace('_', ' ')}</span>
                          </div>
                          
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Duration:</span>
                            <span>{challenge.duration_days} days</span>
                          </div>
                          
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Participants:</span>
                            <span className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              {challenge.participants_count || 0}
                            </span>
                          </div>
                          
                          <Button 
                            className="w-full" 
                            variant={isJoined ? 'secondary' : 'default'}
                            onClick={() => isJoined ? handleUnjoinChallenge(userChallengeData!.id) : handleJoinChallenge(challenge.id)}
                          >
                            {isJoined ? 'Leave Challenge' : 'Join Challenge'}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Create Challenge Dialog */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Challenge</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateChallenge} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="challenge-name">Challenge Name *</Label>
                <Input
                  id="challenge-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., 30-Day Profit Challenge"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="challenge-description">Description</Label>
                <Textarea
                  id="challenge-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe your challenge..."
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="target-type">Challenge Type</Label>
                <select
                  id="target-type"
                  value={formData.target_type}
                  onChange={(e) => setFormData({ ...formData, target_type: e.target.value as Challenge['target_type'] })}
                  className="w-full p-2 border rounded"
                >
                  <option value="PROFIT_PERCENTAGE">Profit Percentage</option>
                  <option value="WIN_STREAK">Winning Streak</option>
                  <option value="TRADE_COUNT">Number of Trades</option>
                  <option value="PROFIT_AMOUNT">Profit Amount</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="target-value">Target Value *</Label>
                  <Input
                    id="target-value"
                    type="number"
                    step="0.01"
                    value={formData.target_value}
                    onChange={(e) => setFormData({ ...formData, target_value: e.target.value })}
                    placeholder="e.g., 10"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (days) *</Label>
                  <Input
                    id="duration"
                    type="number"
                    value={formData.duration_days}
                    onChange={(e) => setFormData({ ...formData, duration_days: e.target.value })}
                    placeholder="e.g., 30"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Challenge</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};
