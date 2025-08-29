
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ConnectBrokerDialog } from "@/components/ConnectBrokerDialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuthPersistence";
import { 
  Building2, 
  Zap, 
  CheckCircle2, 
  AlertCircle, 
  Plus,
  FileText,
  Clock
} from "lucide-react";
import { toast } from "sonner";

interface Broker {
  id: string;
  name: string;
  logo_url?: string;
  api_endpoint?: string;
  is_active: boolean;
}

interface BrokerConnection {
  id: string;
  broker_id: string;
  is_active: boolean;
  connected_at: string;
  brokers?: Broker;
}

export const BrokerSyncModule = ({ onBack }: { onBack: () => void }) => {
  const [brokers, setBrokers] = useState<Broker[]>([]);
  const [connections, setConnections] = useState<BrokerConnection[]>([]);
  const [showConnectDialog, setShowConnectDialog] = useState(false);
  const [selectedBroker, setSelectedBroker] = useState<Broker | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    fetchBrokers();
    if (user) {
      fetchConnections();
    }
  }, [user]);

  const fetchBrokers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('brokers')
        .select('*')
        .eq('is_active', true);

      if (error) {
        console.error('Error fetching brokers:', error);
        toast.error('Failed to fetch brokers');
        return;
      }

      if (data && Array.isArray(data)) {
        setBrokers(data);
      }
    } catch (error) {
      console.error('Error fetching brokers:', error);
      toast.error('Failed to fetch brokers');
    } finally {
      setLoading(false);
    }
  };

  const fetchConnections = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('broker_connections')
        .select('*, brokers(*)')
        .eq('user_id', user.id);

      if (error) {
        console.error('Error fetching broker connections:', error);
        toast.error('Failed to fetch broker connections');
        return;
      }

      if (data && Array.isArray(data)) {
        setConnections(data);
      }
    } catch (error) {
      console.error('Error fetching broker connections:', error);
      toast.error('Failed to fetch broker connections');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-trading-bg via-slate-900 to-trading-bg p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <Button variant="ghost" onClick={onBack} className="mb-4 text-foreground hover:text-foreground">
              ← Back to Dashboard
            </Button>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-trading-accent to-trading-profit bg-clip-text text-transparent">
              Broker Sync & Connections
            </h1>
            <p className="text-muted-foreground">Connect and synchronize your trading accounts</p>
          </div>
        </div>

        {/* Active Connections */}
        <Card className="bg-trading-card/50 border-trading-accent/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-foreground">
              <CheckCircle2 className="w-6 h-6 text-trading-profit" />
              Active Connections
            </CardTitle>
          </CardHeader>
          <CardContent>
            {connections.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {connections.map((connection) => (
                  <Card key={connection.id} className="bg-trading-bg/30 border-trading-accent/10">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-trading-accent/20 rounded-full flex items-center justify-center">
                          <Building2 className="w-5 h-5 text-trading-accent" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground">{connection.brokers?.name}</h3>
                          <Badge variant="outline" className="text-xs text-trading-profit border-trading-profit/50">
                            Connected
                          </Badge>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">
                        Connected on {new Date(connection.connected_at).toLocaleDateString()}
                      </p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="w-full border-trading-accent/20 text-foreground hover:bg-trading-accent/10"
                      >
                        <Zap className="w-4 h-4 mr-2" />
                        Sync Now
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No Active Connections</h3>
                <p className="text-muted-foreground">Connect a broker to start syncing your trades automatically</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Available Brokers */}
        <Card className="bg-trading-card/50 border-trading-accent/20">
          <CardHeader>
            <CardTitle className="text-foreground">Available Brokers</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">
                <div className="w-8 h-8 border-4 border-trading-accent/30 border-t-trading-accent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading brokers...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {brokers.map((broker) => {
                  const isConnected = connections.some(conn => conn.broker_id === broker.id && conn.is_active);
                  
                  return (
                    <Card key={broker.id} className="bg-trading-bg/30 border-trading-accent/10 hover:border-trading-accent/30 transition-colors">
                      <CardContent className="p-6">
                        <div className="flex items-center gap-4 mb-4">
                          <div className="w-12 h-12 bg-trading-accent/20 rounded-xl flex items-center justify-center">
                            <Building2 className="w-6 h-6 text-trading-accent" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-foreground">{broker.name}</h3>
                            <Badge 
                              variant={broker.is_active ? "default" : "secondary"}
                              className="text-xs"
                            >
                              {broker.is_active ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CheckCircle2 className="w-4 h-4 text-trading-profit" />
                            Real-time sync
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CheckCircle2 className="w-4 h-4 text-trading-profit" />
                            Secure API connection
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CheckCircle2 className="w-4 h-4 text-trading-profit" />
                            Auto trade detection
                          </div>
                        </div>

                        <Button
                          onClick={() => {
                            setSelectedBroker(broker);
                            setShowConnectDialog(true);
                          }}
                          disabled={isConnected || !broker.is_active}
                          className="w-full mt-4 bg-gradient-to-r from-trading-profit to-green-600 hover:from-trading-profit/90 hover:to-green-600/90 text-white disabled:opacity-50"
                        >
                          {isConnected ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 mr-2" />
                              Connected
                            </>
                          ) : (
                            <>
                              <Plus className="w-4 h-4 mr-2" />
                              Connect
                            </>
                          )}
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Contract Upload Section - Disabled */}
        <Card className="bg-trading-card/50 border-trading-accent/20 opacity-60 pointer-events-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-muted-foreground">
              <FileText className="w-6 h-6" />
              Contract Upload
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-semibold text-muted-foreground mb-2">Coming Soon</h3>
              <p className="text-muted-foreground mb-4">
                Upload and sync your trading contracts automatically
              </p>
              <Badge variant="secondary" className="text-muted-foreground">
                <Clock className="w-3 h-3 mr-1" />
                Feature in Development
              </Badge>
            </div>
          </CardContent>
        </Card>

        <ConnectBrokerDialog
          open={showConnectDialog}
          onOpenChange={setShowConnectDialog}
          onConnectionSuccess={() => {
            fetchConnections();
            setShowConnectDialog(false);
            setSelectedBroker(null);
          }}
        />
      </div>
    </div>
  );
};
