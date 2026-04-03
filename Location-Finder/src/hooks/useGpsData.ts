import { useState } from 'react';
import { GPSPointArray } from 'types/gps';
import { toast } from '@/components/ui/use-toast';

interface GpsDataQuery {
  client_id: string;
  start_time: string;
  end_time: string;
}

export function useGpsData() {
  const [data, setData] = useState<GPSPointArray | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchGpsData = async (query: GpsDataQuery) => {
    setIsLoading(true);
    setError(null);

    try {
      console.log('Fetching GPS data with query:', query);
      
      const response = await fetch('/api/gps', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(query),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.error || 
          `API request failed with status ${response.status}`
        );
      }

      const responseData = await response.json();
      
      if (!responseData.data) {
        throw new Error('Invalid response format: missing data property');
      }

      setData(responseData);
      return responseData;
    } catch (err) {
      console.error('Error fetching GPS data:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const queryGpsDataByDeviceName = async (deviceName: string, startDate: Date, endDate: Date) => {
    return fetchGpsData({
      client_id: deviceName,
      start_time: startDate.toISOString(),
      end_time: endDate.toISOString()
    });
  };

  return {
    gpsData: data,
    isLoading,
    error,
    fetchGpsData,
    queryGpsDataByDeviceName,
  };
}