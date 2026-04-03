'use client'
import React, { useCallback, useEffect, useState, useRef } from 'react';
import { 
  MapContainer, 
  TileLayer, 
  LayersControl, 
  Circle,
  Polygon,
  Popup,
  FeatureGroup,
  useMap
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import TraceLayer from '@/plots/plot-gps';
import { GpsEntry, LocationData, GeofenceData } from 'types/gps';
import GeofenceControls from './DrawControl';
import { Button } from "@/components/ui/button";
import DeleteConfirmDialog from '@/components/features/geofence/Deleteconfirm';
import { Edit2, Trash2 } from 'lucide-react';
import CombinedSearchControl  from './SearchOption';
import EnhancedTraceLayer from '@/plots/EnhancedTraceLayer';

const MapBoundsUpdater = ({ gpsEntries }: { gpsEntries: GpsEntry[] }) => {
  const map = useMap();

  useEffect(() => {
    if (gpsEntries.length > 0) {
      const bounds = L.latLngBounds(
        gpsEntries.map(entry => [entry.latitude, entry.longitude])
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [map, gpsEntries]);

  return null;
};


const RefreshControl = ({ onRefresh }: { onRefresh: () => void }) => {
  const map = useMap();
  
  useEffect(() => {
    const refreshControl = L.Control.extend({
      options: {
        position: 'topleft'
      },
      onAdd: function() {
        const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
        const button = L.DomUtil.create('a', '', container);
        button.innerHTML = `<div class="p-1">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.3"/>
          </svg>
        </div>`;
        button.href = '#';
        button.title = 'Refresh Geofences';
        button.role = 'button';
        button.style.backgroundColor = 'white';
        button.style.width = '30px';
        button.style.height = '30px';
        button.style.display = 'flex';
        button.style.alignItems = 'center';
        button.style.justifyContent = 'center';

        L.DomEvent.on(button, 'click', function(e) {
          L.DomEvent.stop(e);
          onRefresh();
        });

        return container;
      }
    });

    const control = new refreshControl();
    map.addControl(control);

    return () => {
      map.removeControl(control);
    };
  }, [map, onRefresh]);

  return null;
};

interface LocationMapProps {
  gpsEntries: GpsEntry[];
  selectedTrailer: string | null;
  startDate?: Date | null;
  endDate?: Date | null; 
  onLocationSelect?: (location: string) => void;
  onGeofenceCreate?: (coordinates: [number, number][], geofenceData: GeofenceData) => void;
  onGeofenceUpdate?: (oldName: string, coordinates: [number, number][], geofenceData: GeofenceData) => void;
  onGeofenceDelete?: (locationName: string) => void;
  onGeofenceDraw?: (coordinates: [number, number][], layer: L.Layer | null) => void;
  showGeofenceDialog: boolean;
  setShowGeofenceDialog: (show: boolean) => void;
  drawnGeofence: { coordinates: [number, number][]; layer: L.Layer } | null;
  setDrawnGeofence: (geofence: { coordinates: [number, number][]; layer: L.Layer } | null) => void;
  locations: Record<string, LocationData>;
  onRefreshLocations: () => Promise<void>;
  isGpsQueryActive?: boolean;
  isEditing: boolean;
  editingGeofence: GeofenceData | null;
  startEditing?: (geofence: GeofenceData, coordinates: [number, number][]) => void;
  showDeleteConfirmDialog: boolean;
  setShowDeleteConfirmDialog: (show: boolean) => void;
  geofenceToDelete: string | null;
  handleDeleteGeofence: () => void;
  confirmDeleteGeofence: (name: string) => void;
  filterGpsData?: boolean;
  isDetailedPlot?: boolean;
}

const LocationMap: React.FC<LocationMapProps> = ({
  gpsEntries,
  selectedTrailer,
  startDate,
  endDate,
  onLocationSelect,
  onGeofenceCreate,
  onGeofenceUpdate,
  onGeofenceDraw,
  showGeofenceDialog,
  setShowGeofenceDialog,
  drawnGeofence,
  setDrawnGeofence,
  locations = {},
  onRefreshLocations,
  isEditing,
  editingGeofence,
  startEditing,
  showDeleteConfirmDialog,
  setShowDeleteConfirmDialog,
  geofenceToDelete,
  handleDeleteGeofence,
  confirmDeleteGeofence,
  filterGpsData,
  isDetailedPlot = false
}) => {
  const [mapCenter] = useState<[number, number]>([54.5095, 9.5015]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const mapRef = useRef<L.Map | null>(null);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshLocations();
    } finally {
      setIsRefreshing(false);
    }
  };

  const calculatePolygonCenter = useCallback((coordinates: [number, number][]) => {
    if (!coordinates || coordinates.length === 0) {
      return [0, 0]; 
    }
    
    if (coordinates.length === 1) {
      return coordinates[0];
    }
    
    let lat = 0;
    let lng = 0;
    
    coordinates.forEach(coord => {
      lat += coord[0];
      lng += coord[1];
    });
    
    return [
      lat / coordinates.length,
      lng / coordinates.length
    ] as [number, number];
  }, []);

  const getGoogleMapsUrl = useCallback((lat: number, lng: number) => {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }, []);

const renderLocations = useCallback(() => {
  const handleEditClick = (name: string, data: LocationData) => {
    if (!startEditing) return;
    
    const geofenceData: GeofenceData = {
      name: name,
      city: '',  
      country: data.country || '',
      locationCategory: data.location_type || '',
      valueCategory: data.value_category || null,
      risk: data.risk === 1
    };
    
    startEditing(geofenceData, data.coordinates);
  };

  return Object.entries(locations)
    .filter(([name]) => name !== 'Baltic_Sea')
    .map(([name, data]) => {
      const isSinglePoint = data.coordinates.length === 1;
      
      if (isSinglePoint) {
        return (
          <Circle
            key={name}
            center={[data.coordinates[0][0], data.coordinates[0][1]]}
            pathOptions={{
              color: 'red',
              fillColor: 'red',
              fillOpacity: 0.4,
              weight: 1
            }}
            radius={5} 
            eventHandlers={{
              click: () => onLocationSelect?.(name)
            }}
          >
            <Popup>
              <div className="text-slate-900">
                <strong>{name}</strong>
                <br />
                Type: {data.location_type}
                <br />
                Country: {data.country}
                <br />
                {data.value_category && (
                  <>
                    Value: {data.value_category}
                    <br />
                  </>
                )}
                {data.risk === 1 && (
                  <>
                    <span className="text-red-600 font-semibold">⚠️ Risk Location</span>
                    <br />
                  </>
                )}
                <a 
                  href={getGoogleMapsUrl(data.coordinates[0][0], data.coordinates[0][1])}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 underline mt-1 inline-block"
                >
                  Open in Google Maps
                </a>
                <div className="flex gap-2 mt-2">
                  <Button 
                    size="sm" 
                    className="bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-1 py-1 px-2 h-auto text-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditClick(name, data);
                    }}
                  >
                    <Edit2 size={12} />
                    Edit
                  </Button>
                  <Button 
                    size="sm" 
                    variant="destructive"
                    className="bg-red-600 text-white hover:bg-red-700 flex items-center gap-1 py-1 px-2 h-auto text-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      confirmDeleteGeofence(name);
                    }}
                  >
                    <Trash2 size={12} />
                    Delete
                  </Button>
                </div>
              </div>
            </Popup>
          </Circle>
        );
      }
      
      const polygonCoords = data.coordinates.map(
        (coord: [number, number]) => [coord[0], coord[1]] as [number, number]
      );
      
      const centerCoords = calculatePolygonCenter(polygonCoords);
      
      return (
        <Polygon
          key={name}
          positions={polygonCoords}
          pathOptions={{
            color: 'blue',
            weight: 2,
            fillColor: 'blue',
            fillOpacity: 0.2
          }}
          eventHandlers={{
            click: () => onLocationSelect?.(name)
          }}
        >
          <Popup>
            <div className="text-slate-900">
              <strong>{name}</strong>
              <br />
              Type: {data.location_type}
              <br />
              Country: {data.country}
              <br />
              {data.value_category && (
                <>
                  Value: {data.value_category}
                  <br />
                </>
              )}
              {data.risk === 1 && (
                <>
                  <span className="text-red-600 font-semibold">⚠️ Risk Location</span>
                  <br />
                </>
              )}
              <a 
                href={getGoogleMapsUrl(centerCoords[0], centerCoords[1])}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 underline mt-1 inline-block"
              >
                Open in Google Maps
              </a>
              <div className="flex gap-2 mt-2">
                <Button 
                  size="sm" 
                  className="bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-1 py-1 px-2 h-auto text-xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditClick(name, data);
                  }}
                >
                  <Edit2 size={12} />
                  Edit
                </Button>
                <Button 
                  size="sm" 
                  variant="destructive"
                  className="bg-red-600 text-white hover:bg-red-700 flex items-center gap-1 py-1 px-2 h-auto text-xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    confirmDeleteGeofence(name);
                  }}
                >
                  <Trash2 size={12} />
                  Delete
                </Button>
              </div>
            </div>
          </Popup>
        </Polygon>
      );
    });
}, [locations, onLocationSelect, startEditing, confirmDeleteGeofence, getGoogleMapsUrl, calculatePolygonCenter]);

  const handleGeofenceDraw = useCallback((coordinates: [number, number][], layer: L.Layer | null) => {
    if (onGeofenceDraw) {
      onGeofenceDraw(coordinates, layer);
    }
    
    if (!layer) {
      setDrawnGeofence(null);
      return;
    }

    setDrawnGeofence({
      coordinates,
      layer
    });
  }, [onGeofenceDraw, setDrawnGeofence]);

  const handleGeofenceUpdate = useCallback((oldName: string, coordinates: [number, number][], geofenceData: GeofenceData) => {
    if (onGeofenceUpdate) {
      onGeofenceUpdate(oldName, coordinates, geofenceData);
    }
  }, [onGeofenceUpdate]);


useEffect(() => {
  if (mapRef.current) {
    mapRef.current.invalidateSize();
    
    if (isEditing && drawnGeofence && drawnGeofence.coordinates.length > 0) {
      const bounds = L.latLngBounds(
        drawnGeofence.coordinates.map(coord => [coord[0], coord[1]])
      );
      mapRef.current.fitBounds(bounds, { padding: [50, 50] });
    }
  }
}, [isEditing, drawnGeofence]);

  return (
    <div className="relative h-full w-full bg-slate-900">
      <style>
        {`
          /* Control button text color */
          .leaflet-bar a,
          .leaflet-draw-toolbar a,
          .leaflet-control-layers-toggle,
          .leaflet-control-zoom-in,
          .leaflet-control-zoom-out {
            color: #000000 !important;  /* Black text for +/- symbols */
          }

          /* Layer control text */
          .leaflet-control-layers label,
          .leaflet-control-layers-list {
            color: #000000 !important;  /* Black text for layer labels */
          }

          /* Keep rest of your existing styles */
          .leaflet-bar a,
          .leaflet-draw-toolbar a,
          .leaflet-control-layers-toggle {
            background-color: white !important;
            border: 1px solid rgba(209, 213, 219, 0.8) !important;
            width: 30px !important;
            height: 30px !important;
            line-height: 30px !important;
            margin-bottom: 4px !important;
            border-radius: 4px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
          }

          .leaflet-control-layers-expanded {
            padding: 6px 10px 6px 6px !important;
            background-color: white !important;
            border: 1px solid rgba(209, 213, 219, 0.8) !important;
            border-radius: 4px !important;
          }
        `}
      </style>
      <MapContainer 
        center={mapCenter}
        zoom={5}
        minZoom={3}
        maxZoom={20}
        className="h-full w-full"
        style={{ background: '#1e1e1e' }}
        ref={mapRef}
      >
        <RefreshControl onRefresh={handleRefresh} />
        <CombinedSearchControl 
          position="bottomright" 
          locations={locations}
        />
        <GeofenceControls 
          position="topleft"
          onGeofenceCreate={onGeofenceCreate}
          onGeofenceUpdate={handleGeofenceUpdate}
          onGeofenceDraw={handleGeofenceDraw}
          showGeofenceDialog={showGeofenceDialog}
          setShowGeofenceDialog={setShowGeofenceDialog}
          drawnGeofence={drawnGeofence}
          isEditing={isEditing}
          editingGeofence={editingGeofence}
        />
        
        <DeleteConfirmDialog
          open={showDeleteConfirmDialog}
          onOpenChange={setShowDeleteConfirmDialog}
          locationName={geofenceToDelete}
          onConfirm={handleDeleteGeofence}
        />
        
        <MapBoundsUpdater gpsEntries={gpsEntries} />
        
        <LayersControl position="topright">
          <LayersControl.BaseLayer checked name="OpenStreetMap">
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              maxZoom={20}
            />
          </LayersControl.BaseLayer>
          
          <LayersControl.BaseLayer name="Satellite">
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
              maxZoom={20}
            />
          </LayersControl.BaseLayer>

          <LayersControl.Overlay checked name="Locations">
            <FeatureGroup>{renderLocations()}</FeatureGroup>
          </LayersControl.Overlay>

          <LayersControl.Overlay checked name="GPS Traces">
          <TraceLayer
            gpsEntries={gpsEntries}
            selectedTrailer={selectedTrailer}
            startDate={startDate}
            endDate={endDate}
            filterGpsData={filterGpsData}
            isDetailedPlot={isDetailedPlot}
          />
          </LayersControl.Overlay>
        </LayersControl>
        {isRefreshing && (
          <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-[1000] bg-slate-800 text-white px-4 py-2 rounded-md shadow-lg">
            Refreshing geofences...
          </div>
        )}
      </MapContainer>
    </div>
  );
};

export default React.memo(LocationMap);