
import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Building, Key, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { ConnectBrokerDialog } from "./ConnectBrokerDialog";

interface Broker {
  id: string;
  name: string;
  api_endpoint?: string;
  logo_url?: string;
  is_active: boolean;
}

interface BrokerConnection {
  id: string;
  broker_id: string;
  is_active: boolean;
  connected_at: string;
  brokers: Broker;
}

export const BrokerConnectionsPage = () => {
  const [connections, setConnections] = useState<BrokerConnection[]>([]);
  const [availableBrokers, setAvailableBrokers] = useState<Broker[]>([]);
  const [loading, setLoading] = useState(true);
  const [showConnectDialog, setShowConnectDialog] = useState(false);
  const { user } = useAuth();

  const fetchData = async () => {
    if (!user) return;

    try {
      // Fetch user's broker connections
      const { data: connectionsData, error: connectionsError } = await supabase
        .from('user_broker_connections')
        .select(`
          *,
          brokers (*)
        `)
        .eq('user_id', user.id);

      if (connectionsError) {
        console.error('Error fetching connections:', connectionsError);
        toast.error('Failed to fetch broker connections');
      } else {
        setConnections(connectionsData || []);
      }

      // Fetch available brokers
      const { data: brokersData, error: brokersError } = await supabase
        .from('brokers')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (brokersError) {
        console.error('Error fetching brokers:', brokersError);
        toast.error('Failed to fetch brokers');
      } else {
        setAvailableBrokers(brokersData || []);
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const disconnectBroker = async (connectionId: string) => {
    try {
      const { error } = await supabase
        .from('user_broker_connections')
        .update({ is_active: false })
        .eq('id', connectionId);

      if (error) {
        console.error('Error disconnecting broker:', error);
        toast.error('Failed to disconnect broker');
      } else {
        toast.success('Broker disconnected successfully');
        fetchData();
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to disconnect broker');
    }
  };

  if (loading) {
    return <div className="p-6">Loading broker connections...</div>;
  }

  const connectedBrokerIds = connections.map(conn => conn.broker_id);
  const unconnectedBrokers = availableBrokers.filter(broker => !connectedBrokerIds.includes(broker.id));

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Broker Connections</h1>
          <p className="text-muted-foreground">Connect your trading accounts for automatic trade sync</p>
        </div>
        {unconnectedBrokers.length > 0 && (
          <Button onClick={() => setShowConnectDialog(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Connect Broker
          </Button>
        )}
      </div>

      {connections.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <Building className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-4">No broker connections found. Connect your first broker to start syncing trades!</p>
            {unconnectedBrokers.length > 0 && (
              <Button onClick={() => setShowConnectDialog(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Connect Your First Broker
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {connections.map((connection) => (
            <Card key={connection.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex items-center space-x-2">
                    <Building className="w-5 h-5 text-trading-accent" />
                    <CardTitle className="text-lg">{connection.brokers.name}</CardTitle>
                  </div>
                  <Badge variant={connection.is_active ? 'default' : 'secondary'}>
                    {connection.is_active ? 'Connected' : 'Disconnected'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <Key className="w-4 h-4" />
                    <span>API credentials stored securely</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <Shield className="w-4 h-4" />
                    <span>Encrypted connection</span>
                  </div>
                  <div className="pt-2 border-t">
                    <p className="text-xs text-muted-foreground">
                      Connected {new Date(connection.connected_at).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  {connection.is_active && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => disconnectBroker(connection.id)}
                      className="w-full"
                    >
                      Disconnect
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConnectBrokerDialog
        open={showConnectDialog}
        onOpenChange={setShowConnectDialog}
        availableBrokers={unconnectedBrokers}
        onBrokerConnected={fetchData}
      />
    </div>
  );
};
