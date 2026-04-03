import { useState, useEffect, useCallback, useRef } from 'react';
import { GeofenceData, CreateGeofenceData } from 'types/gps';
import { toast } from '@/components/ui/use-toast';
import type { Layer } from 'leaflet';

export function useGeofences() {
  const [geofences, setGeofences] = useState<Record<string, [number, number][]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initAttempts = useRef(0);
  const maxAttempts = 3;

  const [showGeofenceDialog, setShowGeofenceDialog] = useState(false);
  const [drawnGeofence, setDrawnGeofence] = useState<{ 
    coordinates: [number, number][]; 
    layer: Layer | null 
  } | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editingGeofence, setEditingGeofence] = useState<GeofenceData | null>(null);
  const [showDeleteConfirmDialog, setShowDeleteConfirmDialog] = useState(false);
  const [geofenceToDelete, setGeofenceToDelete] = useState<string | null>(null);

  const fetchGeofences = useCallback(async () => {
    try {
      const response = await fetch('/api/geofences');
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch geofences');
      }

      const { data } = await response.json();

      if (!data || data.length === 0) {
        console.log('No locations found, setting empty object');
        setGeofences({});
        setIsLoading(false);
        return;
      }

const transformedGeofences = data.reduce(
  (acc: Record<string, [number, number][]>, location: any) => {
    if (location?.location && Array.isArray(location?.coordinates)) {
      acc[location.location] = location.coordinates;
    }
    return acc;
  },
  {} as Record<string, [number, number][]>
);

      setGeofences(transformedGeofences);
    } catch (err) {
      console.error('Error in fetchGeofences:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch locations');
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : 'Failed to fetch locations',
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createGeofence = async (data: CreateGeofenceData) => {
    try {
      const response = await fetch('/api/geofences', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create geofence');
      }

      setGeofences(prev => ({
        ...prev,
        [data.name]: data.coordinates
      }));

      toast({
        title: "Success",
        description: "Geofence created successfully",
      });

    } catch (err) {
      console.error('Error creating location:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred while creating location';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    }
  };

  const updateGeofence = async (oldName: string, data: CreateGeofenceData) => {
    try {
      const response = await fetch(`/api/geofences/${encodeURIComponent(oldName)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update geofence');
      }

      setGeofences(prev => {
        const updated = { ...prev };
        if (oldName !== data.name) {
          delete updated[oldName];
        }
        updated[data.name] = data.coordinates;
        return updated;
      });

      toast({
        title: "Success",
        description: "Geofence updated successfully",
      });

    } catch (err) {
      console.error('Error updating location:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred while updating location';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    }
  };

  const deleteGeofence = async (locationName: string) => {
    try {
      const response = await fetch(`/api/geofences/${encodeURIComponent(locationName)}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete geofence');
      }

      setGeofences(prev => {
        const updated = { ...prev };
        delete updated[locationName];
        return updated;
      });

      toast({
        title: "Success",
        description: "Geofence deleted successfully",
      });

    } catch (err) {
      console.error('Error deleting location:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred while deleting location';
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw new Error(errorMessage);
    }
  };

  const handleGeofenceDraw = useCallback((coordinates: [number, number][], layer: Layer | null) => {
    if (coordinates.length > 0) {
      setDrawnGeofence({ coordinates, layer: layer! });
    } else {
      setDrawnGeofence(null);
    }
  }, []);

  const startEditing = useCallback((geofence: GeofenceData, coordinates: [number, number][]) => {
    setEditingGeofence(geofence);
    setIsEditing(true);
    
    if (typeof window !== 'undefined') {
      import('leaflet').then(L => {
        setDrawnGeofence({ 
          coordinates, 
          layer: new L.Polygon(coordinates.map(coord => [coord[0], coord[1]]))
        });
      });
    } else {
      setDrawnGeofence({ 
        coordinates, 
        layer: null
      });
    }
  }, []);

  const confirmDelete = (locationName: string) => {
    setGeofenceToDelete(locationName);
    setShowDeleteConfirmDialog(true);
  };

  const handleDelete = async () => {
    if (geofenceToDelete) {
      await deleteGeofence(geofenceToDelete);
      setShowDeleteConfirmDialog(false);
      setGeofenceToDelete(null);
    }
  };

  const resetGeofenceState = useCallback(() => {
    setEditingGeofence(null);
    setIsEditing(false);
    setDrawnGeofence(null);
    setShowGeofenceDialog(false);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const initializeGeofences = async () => {
      if (isMounted) {
        await fetchGeofences();
      }
    };

    initializeGeofences();

    return () => {
      isMounted = false;
    };
  }, [fetchGeofences]);

  return {
    geofences,
    isLoading,
    error,
    createGeofence,
    updateGeofence,
    deleteGeofence,
    confirmDelete,
    refreshGeofences: fetchGeofences,
    showGeofenceDialog,
    setShowGeofenceDialog,
    showDeleteConfirmDialog,
    setShowDeleteConfirmDialog,
    geofenceToDelete,
    handleDelete,
    drawnGeofence,
    isEditing,
    editingGeofence,
    handleGeofenceDraw,
    startEditing,
    resetGeofenceState,
  };
}