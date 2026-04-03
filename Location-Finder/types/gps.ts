export interface GpsEntry {
  Time: string;
  _time?: string; 
  latitude: number;
  longitude: number;
  speed?: number;
  speedInKmh?: number;
  device_id?: string;
  trailer?: string;
  location?: string;
}

export type GPSPoint = {
  _time: string;
  latitude: number;
  longitude: number;
  speedInKmh: number;
  device_id?: string;
  trailer?: string;
}


export interface GPSPointArray {
  client_id: string;
  data: GPSPoint[];
  trailer?: string;
}

export type DatabaseDataRequest = {
  client_id: string;
  start_time: string;
  end_time: string;
}

export interface LocationData {
  coordinates: [number, number][];
  location_type: string;
  country: string;
}

export interface GeofenceData {
  name: string;
  city: string;
  country: string;
  locationCategory: string;
  risk: boolean;
  valueCategory: string | null;
  coordinates?: [number, number][];
}

export interface LocationMapProps {
  gpsEntries: GpsEntry[];
  selectedTrailer: string | null;
  startDate: Date | null;
  onLocationSelect?: (location: string) => void;
  onGeofenceCreate?: (coordinates: [number, number][], geofenceData: GeofenceData) => void;
  onGeofenceDraw?: (coordinates: [number, number][], layer: L.Layer | null) => void;
  showGeofenceDialog: boolean;
  setShowGeofenceDialog: (show: boolean) => void;
  drawnGeofence: { coordinates: [number, number][]; layer: L.Layer } | null;
  setDrawnGeofence: (geofence: { coordinates: [number, number][]; layer: L.Layer } | null) => void;
  locations: Record<string, LocationData>;
  onRefreshLocations: () => Promise<void>;
}

export interface TraceLayerProps {
  gpsEntries: GpsEntry[];
  selectedTrailer: string | null;
  startDate?: Date | null;  
  endDate?: Date | null;
  isGpsQueryActive?: boolean;
  filterGpsData?: boolean;
}

export interface CreateGeofenceData {
  name: string;
  coordinates: [number, number][];
  locationCategory: string;
  country: string;
}

export interface LocationUpdateData {
  location: string;
  coordinates: [number, number][];
  location_type: string | null;
  country: string;
}

export interface LocationData {
  coordinates: [number, number][];
  location_type: string;
  country: string;
  risk: number;
  value_category: string | null;
}
