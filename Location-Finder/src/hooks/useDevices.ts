
import { useState, useEffect, useCallback } from 'react';
import { getSupabaseClient } from '@/utils/supabase/client';
import { toast } from '@/components/ui/use-toast';


export interface Device {
  device_id: string;
  device_name: string;
  trailer: string;
}

export function useDevices() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDevices = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const supabase = getSupabaseClient();
      
      if (!supabase) {
        throw new Error('Supabase client is not initialized');
      }
      
      const { data, error: supabaseError } = await supabase
        .from('devices')
        .select('device_id, device_name, trailer');
      
      if (supabaseError) {
        throw new Error(supabaseError.message);
      }
      
      if (!data || !Array.isArray(data)) {
        console.warn('No devices data returned from Supabase or data is not an array');
        setDevices([]);
        return;
      }
      
      // Ensure we have all required fields and set defaults for missing ones
      const processedDevices = data.map(device => ({
        device_id: device.device_id || `device-${Math.random().toString(36).substring(2, 9)}`,
        device_name: device.device_name || device.device_id || 'Unnamed Device',
        trailer: device.trailer || 'Unknown'
      }));
      
      console.log(`Loaded ${processedDevices.length} devices from Supabase`);
      setDevices(processedDevices);
    } catch (err) {
      console.error('Error fetching devices:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch devices';
      setError(errorMessage);
      
      // Display toast only on actual errors, not when no devices are found
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  return {
    devices,
    isLoading,
    error,
    refetchDevices: fetchDevices
  };
}