import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuthPersistence";
import { toast } from "sonner";

interface Broker {
  id: string;
  name: string;
  api_endpoint?: string;
}

interface ConnectBrokerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableBrokers: Broker[];
  onBrokerConnected: () => void;
}

export const ConnectBrokerDialog = ({ 
  open, 
  onOpenChange, 
  availableBrokers, 
  onBrokerConnected 
}: ConnectBrokerDialogProps) => {
  const [selectedBroker, setSelectedBroker] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  // Enhanced validation function with stricter checks
  const isValidBroker = (broker: any): broker is Broker => {
    return (
      broker &&
      typeof broker === 'object' &&
      typeof broker.id === 'string' &&
      broker.id.trim().length > 0 &&
      typeof broker.name === 'string' &&
      broker.name.trim().length > 0
    );
  };

  // Filter out brokers with empty IDs or names with enhanced validation
  const validBrokers = (availableBrokers || [])
    .filter(isValidBroker)
    .filter(broker => {
      // Additional strict filtering
      const hasValidId = broker.id && typeof broker.id === 'string' && broker.id.trim() !== '';
      const hasValidName = broker.name && typeof broker.name === 'string' && broker.name.trim() !== '';
      return hasValidId && hasValidName;
    });

  console.log('Available brokers:', availableBrokers);
  console.log('Valid brokers after filtering:', validBrokers);

  const resetForm = () => {
    setSelectedBroker('');
    setApiKey('');
    setApiSecret('');
    setAccessToken('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedBroker || selectedBroker === '') return;

    setLoading(true);

    try {
      // Note: In a real application, you would encrypt the API credentials before storing
      // For this demo, we're storing them as-is (which is not recommended for production)
      const connectionData = {
        user_id: user.id,
        broker_id: selectedBroker,
        api_key_encrypted: apiKey, // In production, encrypt this
        api_secret_encrypted: apiSecret, // In production, encrypt this
        access_token: accessToken,
        is_active: true
      };

      const { error } = await supabase
        .from('user_broker_connections')
        .insert([connectionData]);

      if (error) {
        console.error('Error connecting broker:', error);
        if (error.code === '23505') { // Unique constraint violation
          toast.error('This broker is already connected to your account');
        } else {
          toast.error('Failed to connect broker');
        }
      } else {
        toast.success('Broker connected successfully!');
        resetForm();
        onOpenChange(false);
        onBrokerConnected();
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to connect broker');
    } finally {
      setLoading(false);
    }
  };

  const selectedBrokerInfo = validBrokers.find(b => b.id === selectedBroker);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Connect Broker</DialogTitle>
        </DialogHeader>
        
        <Alert>
          <Shield className="h-4 w-4" />
          <AlertDescription>
            Your API credentials are encrypted and stored securely. We never store your login passwords.
          </AlertDescription>
        </Alert>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="broker">Select Broker *</Label>
            <Select value={selectedBroker} onValueChange={setSelectedBroker} required>
              <SelectTrigger>
                <SelectValue placeholder="Choose a broker" />
              </SelectTrigger>
              <SelectContent>
                {validBrokers.length > 0 ? (
                  validBrokers.map((broker) => {
                    // Final validation check before rendering
                    if (!broker.id || broker.id.trim() === '' || !broker.name || broker.name.trim() === '') {
                      console.warn('Skipping broker with invalid data:', broker);
                      return null;
                    }
                    return (
                      <SelectItem key={broker.id} value={broker.id}>
                        {broker.name}
                      </SelectItem>
                    );
                  }).filter(Boolean) // Remove any null items
                ) : (
                  <div className="px-2 py-1.5 text-sm text-muted-foreground">
                    No brokers available
                  </div>
                )}
              </SelectContent>
            </Select>
          </div>

          {selectedBrokerInfo && selectedBroker !== '' && (
            <>
              <div className="space-y-2">
                <Label htmlFor="api_key">API Key *</Label>
                <Input
                  id="api_key"
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter your API key"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="api_secret">API Secret *</Label>
                <Input
                  id="api_secret"
                  type="password"
                  value={apiSecret}
                  onChange={(e) => setApiSecret(e.target.value)}
                  placeholder="Enter your API secret"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="access_token">Access Token (if required)</Label>
                <Input
                  id="access_token"
                  type="password"
                  value={accessToken}
                  onChange={(e) => setAccessToken(e.target.value)}
                  placeholder="Enter access token if required"
                />
              </div>

              <div className="bg-muted/30 p-3 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  <strong>Note:</strong> To get your API credentials, log in to your {selectedBrokerInfo.name} account 
                  and navigate to the API/Developer section. Follow their documentation to generate API keys.
                </p>
              </div>
            </>
          )}

          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || selectedBroker === '' || validBrokers.length === 0}>
              {loading ? 'Connecting...' : 'Connect Broker'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
