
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
    // DISABLED: Devices table fetching is disabled for now
    console.log('Devices table fetching is currently disabled');
    setDevices([]);
    setIsLoading(false);
    setError(null);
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