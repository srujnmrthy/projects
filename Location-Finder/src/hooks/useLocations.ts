// hooks/useLocations.ts
import { useState, useEffect, useCallback, useRef } from 'react';
import { LocationData, GeofenceData } from 'types/gps';
import { toast } from '@/components/ui/use-toast';

export function useLocations() {
  const [locations, setLocations] = useState<Record<string, LocationData>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const locationCache = useRef<{
    data: Record<string, LocationData>;
    timestamp: number;
  } | null>(null);
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  const fetchLocations = useCallback(async (forceRefresh = false) => {
    if (!forceRefresh && locationCache.current && 
      (Date.now() - locationCache.current.timestamp) < CACHE_DURATION) {
      setLocations(locationCache.current.data);
      setIsLoading(false);
      return locationCache.current.data;
    }
    
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/locations');
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch locations');
      }

      const { data } = await response.json();

      if (!data || data.length === 0) {
        console.log('No locations found, setting empty object');
        setLocations({});
        locationCache.current = {
          data: {},
          timestamp: Date.now()
        };
        return {};
      }

      const transformedLocations = data.reduce(
        (acc: Record<string, LocationData>, item: any) => {
          try {
            if (!item.location) return acc;
            
            const coords = Array.isArray(item.coordinates) 
              ? (Array.isArray(item.coordinates[0]) 
                  ? item.coordinates 
                  : [item.coordinates])
              : [];

            acc[item.location] = {
              coordinates: coords,
              location_type: item.location_type || 'Unknown',
              country: item.country || 'Unknown',
            };
          } catch (err) {
            console.error(`Error processing location ${item.location}:`, err);
            toast({
              title: "Warning",
              description: `Error processing location ${item.location}`,
              variant: "destructive",
            });
          }
          return acc;
        },
        {} as Record<string, LocationData>
      );

      setLocations(transformedLocations);
      locationCache.current = {
        data: transformedLocations,
        timestamp: Date.now()
      };
      return transformedLocations;
    } catch (err) {
      console.error('Error fetching locations:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch locations';
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [CACHE_DURATION]);

  const createLocation = useCallback(async (data: GeofenceData, coordinates: [number, number][]) => {
    try {
      const response = await fetch('/api/locations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: data.name,
          coordinates: coordinates,
          locationCategory: data.locationCategory,
          country: data.country,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create location');
      }

      toast({
        title: "Success",
        description: "Location created successfully",
      });
      
      if (locationCache.current) {
        locationCache.current.data[data.name] = {
          coordinates,
          location_type: data.locationCategory,
          country: data.country,
        };
      }
      
      setLocations(prev => ({
        ...prev,
        [data.name]: {
          coordinates,
          location_type: data.locationCategory,
          country: data.country,
        }
      }));
      
      return true;
    } catch (err) {
      console.error('Error creating location:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to create location';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      return false;
    }
  }, []);

  const updateLocation = useCallback(async (oldName: string, data: GeofenceData, coordinates: [number, number][]) => {
    try {
      const response = await fetch(`/api/locations/${encodeURIComponent(oldName)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: data.name,
          coordinates: coordinates,
          locationCategory: data.locationCategory,
          country: data.country,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update location');
      }

      toast({
        title: "Success",
        description: "Location updated successfully",
      });
      
      setLocations(prev => {
        const updated = { ...prev };
        if (oldName !== data.name) {
          delete updated[oldName];
        }
        updated[data.name] = {
          coordinates,
          location_type: data.locationCategory,
          country: data.country,
        };
        return updated;
      });
      
      if (locationCache.current) {
        if (oldName !== data.name) {
          delete locationCache.current.data[oldName];
        }
        locationCache.current.data[data.name] = {
          coordinates,
          location_type: data.locationCategory,
          country: data.country,
        };
      }
      
      return true;
    } catch (err) {
      console.error('Error updating location:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to update location';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      return false;
    }
  }, []);

  const deleteLocation = useCallback(async (locationName: string) => {
    try {
      const response = await fetch(`/api/locations/${encodeURIComponent(locationName)}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete location');
      }

      toast({
        title: "Success",
        description: "Location deleted successfully",
      });
      
      setLocations(prev => {
        const updated = { ...prev };
        delete updated[locationName];
        return updated;
      });
      
      if (locationCache.current) {
        delete locationCache.current.data[locationName];
      }
      
      return true;
    } catch (err) {
      console.error('Error deleting location:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete location';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      return false;
    }
  }, []);

  const refetchLocations = useCallback(async () => {
    try {
      const data = await fetchLocations(true);
      toast({
        title: "Success",
        description: "Locations refreshed successfully",
      });
      return data;
    } catch {
      console.log("Failed to refresh locations");
      return null;
    }
  }, [fetchLocations]);

  useEffect(() => {
    refetchLocations().catch(error => {
      console.error('Initial locations fetch failed:', error);
    });
  }, [refetchLocations]); 

  return {
    locations,
    isLoading,
    error,
    fetchLocations,
    refetchLocations,
    createLocation,
    updateLocation,
    deleteLocation
  };
}