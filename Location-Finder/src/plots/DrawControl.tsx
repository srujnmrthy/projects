import { useEffect, useRef, useState, useCallback } from 'react';
import { useLeafletContext } from '@react-leaflet/core';
import L from 'leaflet';
import type { Map as LeafletMap } from 'leaflet';
import 'leaflet-draw';
import 'leaflet-draw/dist/leaflet.draw.css';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue, 
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { GeofenceData } from 'types/gps';

interface GeofenceControlsProps {
  position?: L.ControlPosition;
  onGeofenceCreate?: (coordinates: [number, number][], geofenceData: GeofenceData) => void;
  onGeofenceUpdate?: (oldName: string, coordinates: [number, number][], geofenceData: GeofenceData) => void;
  onGeofenceDraw?: (coordinates: [number, number][], layer: L.Layer | null) => void;
  showGeofenceDialog: boolean;
  setShowGeofenceDialog: (show: boolean) => void;
  drawnGeofence: { coordinates: [number, number][]; layer: L.Layer } | null;
  isEditing: boolean;
  editingGeofence: GeofenceData | null;
}


type LeafletCoord = {
  lat: number;
  lng: number;
};


const GeofenceControls = ({
  position = 'topleft',
  onGeofenceCreate,
  onGeofenceUpdate,
  onGeofenceDraw,
  showGeofenceDialog,
  setShowGeofenceDialog,
  drawnGeofence,
  isEditing,
  editingGeofence
}: GeofenceControlsProps) => {
  const context = useLeafletContext();
  const [geofenceData, setGeofenceData] = useState<GeofenceData>({
    name: '',
    city: '',
    country: '',
    locationCategory: '',
    valueCategory: null,
    risk: false
  });
  
  const [originalName, setOriginalName] = useState<string>('');
  const drawnItemsRef = useRef<L.FeatureGroup | null>(null);
  const drawControlRef = useRef<L.Control.Draw | null>(null);

useEffect(() => {
  if (isEditing && editingGeofence) {
    const fullName = editingGeofence.name;
    setOriginalName(fullName);
    
    const parts = fullName.split('_');
    
    if (parts.length >= 2) {
      const countryCode = parts[parts.length - 1];
      
      const country = countryCode || editingGeofence.country || '';
      
      if (parts.length >= 3) {
        const city = parts[parts.length - 2];
        const baseName = parts.slice(0, parts.length - 2).join('_');
        
        setGeofenceData({
          name: baseName,
          city: city,
          country: country,
          locationCategory: editingGeofence.locationCategory || '',
          valueCategory: editingGeofence.valueCategory,
          risk: editingGeofence.risk || false
        });
      } else {
        const baseName = parts.slice(0, parts.length - 1).join('_');
        
        setGeofenceData({
          name: baseName,
          city: '', 
          country: country,
          locationCategory: editingGeofence.locationCategory || '',
          valueCategory: editingGeofence.valueCategory,
          risk: editingGeofence.risk || false
        });
      }
    } else {

      setGeofenceData({
        name: fullName,
        city: '',
        country: editingGeofence.country || '',
        locationCategory: editingGeofence.locationCategory || '',
        valueCategory: editingGeofence.valueCategory,
        risk: editingGeofence.risk || false
      });
    }
  } else {

    setGeofenceData({
      name: '',
      city: '',
      country: '',
      locationCategory: '',
      valueCategory: null,
      risk: false
    });
    setOriginalName('');
  }
}, [isEditing, editingGeofence]);

  useEffect(() => {
    const map = context.map as LeafletMap;
    
    const drawnItems = new L.FeatureGroup();
    drawnItemsRef.current = drawnItems;
    map.addLayer(drawnItems);

    const options = {
      position,
      draw: {
        marker: false,
        circlemarker: false,
        circle: false,
        polyline: false,
        rectangle: false,
        polygon: {
          allowIntersection: false,
          showArea: true,
          drawError: {
            color: '#e1e4e8',
            message: '<strong>Error:</strong> shape edges cannot cross!'
          },
          shapeOptions: {
            color: '#4f46e5',
            fillColor: '#4f46e5',
            fillOpacity: 0.2,
            weight: 2
          },
          // vertex styling
          vertices: {
            radius: 8,  // Size of the vertex circles
            fillColor: '#ffffff',  // White fill
            color: '#4f46e5',     // Blue border
            weight: 2,            // Border width
            opacity: 1,
            fillOpacity: 1
          }
        }
      },
      edit: {
        featureGroup: drawnItems,
        remove: true,
        edit: {
          selectedPathOptions: {
            color: '#4f46e5',
            fillColor: '#4f46e5',
            fillOpacity: 0.2,
            weight: 2
          },
          // vertex styling for edit mode
          vertices: {
            radius: 8,
            fillColor: '#ffffff',
            color: '#4f46e5',
            weight: 2,
            opacity: 1,
            fillOpacity: 1
          }
        }
      }
    };

    const editOptions = {
      featureGroup: drawnItems,
      remove: true,
      edit: {
        selectedPathOptions: {
          color: '#4f46e5',
          fillColor: '#4f46e5',
          fillOpacity: 0.2,
          weight: 2
        }
      }
    };

    const drawControl = new L.Control.Draw({
      ...options,
      edit: {
        ...editOptions,
        featureGroup: drawnItemsRef.current,
        edit: {
          selectedPathOptions: {
            color: '#4f46e5',
            fillColor: '#4f46e5',
            fillOpacity: 0.2,
            weight: 2
          }
        }
      }
    } as L.Control.DrawConstructorOptions);

    drawControlRef.current = drawControl;
    map.addControl(drawControl);

    const handleCreate = (e: L.LeafletEvent) => {
      const drawEvent = e as L.DrawEvents.Created;
      const layer = drawEvent.layer;
      
      if (layer instanceof L.Polygon) {
        if (drawnItemsRef.current) {
          drawnItemsRef.current.addLayer(layer);
        }
    
        const latLngs = layer.getLatLngs()[0] as L.LatLng[];
        const coordinates = latLngs.map(coord => {
          if (coord instanceof L.LatLng) {
            return [coord.lat, coord.lng] as [number, number];
          }
          const latLng = coord as unknown as LeafletCoord;
          return [latLng.lat, latLng.lng] as [number, number];
        });
    
        if (onGeofenceDraw) {
          onGeofenceDraw(coordinates, layer);
        }
      }
    };

    const handleEdit = (e: L.LeafletEvent) => {
      const drawEvent = e as L.DrawEvents.Edited;
      const layers = drawEvent.layers;
      
      layers.eachLayer((layer: L.Layer) => {
        if (layer instanceof L.Polygon) {
          const latLngs = layer.getLatLngs()[0] as L.LatLng[];
          const coordinates = latLngs.map(coord => {
            if (coord instanceof L.LatLng) {
              return [coord.lat, coord.lng] as [number, number];
            }
            const latLng = coord as unknown as LeafletCoord;
            return [latLng.lat, latLng.lng] as [number, number];
          });

          if (onGeofenceDraw) {
            onGeofenceDraw(coordinates, layer);
          }
        }
      });
    };

    const handleDelete = () => {
      if (drawnItemsRef.current) {
        drawnItemsRef.current.clearLayers();
      }
      if (onGeofenceDraw) {
        onGeofenceDraw([], null);
      }
    };

    map.on(L.Draw.Event.CREATED, handleCreate);
    map.on(L.Draw.Event.EDITED, handleEdit);
    map.on(L.Draw.Event.DELETED, handleDelete);
    map.on(L.Draw.Event.DRAWSTART, () => {
      if (drawnItemsRef.current && drawnItemsRef.current.getLayers().length > 0) {
        drawnItemsRef.current.clearLayers();
      }
    });

    return () => {
      map.off(L.Draw.Event.CREATED, handleCreate);
      map.off(L.Draw.Event.EDITED, handleEdit);
      map.off(L.Draw.Event.DELETED, handleDelete);
      map.off(L.Draw.Event.DRAWSTART);
      
      if (drawControlRef.current) {
        map.removeControl(drawControlRef.current);
      }
      
      if (drawnItemsRef.current) {
        map.removeLayer(drawnItemsRef.current);
      }
    };
  }, [context, position, onGeofenceDraw]);

  useEffect(() => {
    if (drawnGeofence && drawnItemsRef.current) {
      drawnItemsRef.current.clearLayers();
      
      const polygon = L.polygon(drawnGeofence.coordinates.map(coord => [coord[0], coord[1]]), {
        color: '#4f46e5',
        fillColor: '#4f46e5',
        fillOpacity: 0.2,
        weight: 2
      });
      
      drawnItemsRef.current.addLayer(polygon);
      
      if (context.map) {
        context.map.fitBounds(polygon.getBounds());
      }
    }
  }, [drawnGeofence, context.map]);

  const handleDialogClose = () => {
    setShowGeofenceDialog(false);
    setGeofenceData({
      name: '',
      city: '',
      country: '',
      locationCategory: '',
      valueCategory: null,
      risk: false
    });
  };

  const handleSaveGeofence = useCallback(() => {
    if (!geofenceData.name || !drawnGeofence) return;
    
    const updatedGeofenceData = {
      ...geofenceData,
    };
    
    if (isEditing && onGeofenceUpdate) {
      onGeofenceUpdate(originalName, drawnGeofence.coordinates, updatedGeofenceData);
    } else if (onGeofenceCreate) {
      onGeofenceCreate(drawnGeofence.coordinates, updatedGeofenceData);
    }
    
    setGeofenceData({
      name: '',
      city: '',
      country: '',
      locationCategory: '',
      valueCategory: null,
      risk: false
    });
    setShowGeofenceDialog(false);
  }, [
    geofenceData, 
    drawnGeofence, 
    isEditing, 
    originalName, 
    onGeofenceUpdate, 
    onGeofenceCreate, 
    setShowGeofenceDialog
  ]);
    
  const isFormValid = () => {
    return geofenceData.name && 
           geofenceData.country && 
           geofenceData.locationCategory &&
           drawnGeofence !== null && 
           drawnGeofence.coordinates.length > 0;
  };

  return (
    <Dialog 
      open={showGeofenceDialog} 
      onOpenChange={handleDialogClose}
    >
      <DialogContent className="sm:max-w-xl border border-slate-700 bg-slate-900 shadow-xl">
        <DialogHeader className="space-y-3">
          <DialogTitle className="text-2xl font-semibold text-white">
            {isEditing ? 'Edit Geofence' : 'Create New Geofence'}
          </DialogTitle>
          <p className="text-sm text-slate-400">
            {isEditing 
              ? 'Update the geofence details or boundaries by editing the polygon on the map.' 
              : 'Define a new geofence area with its details below.'}
          </p>
        </DialogHeader>

        <div className="grid gap-6 py-4">
          <div className="grid gap-5">
            <div className="space-y-2">
              <div className="text-sm font-medium text-slate-200">Location Name</div>
              <Input
                id="name"
                placeholder="Enter location name"
                value={geofenceData.name}
                onChange={(e) => setGeofenceData(prev => ({ ...prev, name: e.target.value }))}
                className="bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-sm font-medium text-slate-200">City</div>
              <Input
                id="city"
                placeholder="Enter city"
                value={geofenceData.city}
                onChange={(e) => setGeofenceData(prev => ({ ...prev, city: e.target.value }))}
                className="bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500"
              />
            </div>

              <div className="space-y-2">
                <div className="text-sm font-medium text-slate-200">Country</div>
                <Input
                  id="country"
                  placeholder="Enter country"
                  value={geofenceData.country}
                  onChange={(e) => setGeofenceData(prev => ({ ...prev, country: e.target.value }))}
                  className="bg-slate-800 border-slate-700 text-slate-200 placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-sm font-medium text-slate-200">Location Type</div>
              <Select
                value={geofenceData.locationCategory}
                onValueChange={(value) => setGeofenceData(prev => ({ ...prev, locationCategory: value }))}
              >
                <SelectTrigger className="bg-slate-800 border-slate-700 text-slate-200">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem 
                    key="Parking Space" 
                    value="Parking Space"
                    className="text-slate-200 focus:bg-slate-700 focus:text-white"
                  >
                    Parking Space
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>


          </div>
        </div>

        <DialogFooter className="gap-3 sm:gap-3">
          <Button 
            variant="outline" 
            onClick={handleDialogClose}
            className="bg-transparent text-slate-200 border-slate-700 hover:bg-slate-800 hover:text-slate-200"
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSaveGeofence} 
            disabled={!isFormValid()}
            className="bg-blue-600 text-white hover:bg-blue-700 disabled:bg-slate-700"
          >
            {isEditing ? 'Save Changes' : 'Save Geofence'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default GeofenceControls;