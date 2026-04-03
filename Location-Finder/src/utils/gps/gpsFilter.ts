import { GpsEntry } from 'types/gps';

interface EnhancedGpsEntry extends GpsEntry {
  timeDiff?: number;
  distance?: number;
  calculatedSpeedKmh?: number;
  isAnomaly?: boolean;
  coordGroup?: number;
}

/**
 * Calculates the Haversine distance between two GPS coordinates in meters
 * This gives the great-circle distance between two points on a sphere
 */
export function haversineDistance(
  lat1: number, 
  lon1: number, 
  lat2: number, 
  lon2: number
): number {
  const toRadians = (degrees: number) => degrees * Math.PI / 180;
  
  const rlat1 = toRadians(lat1);
  const rlon1 = toRadians(lon1);
  const rlat2 = toRadians(lat2);
  const rlon2 = toRadians(lon2);
  
  // Haversine formula
  const dlon = rlon2 - rlon1;
  const dlat = rlat2 - rlat1;
  const a = 
    Math.sin(dlat/2) * Math.sin(dlat/2) +
    Math.cos(rlat1) * Math.cos(rlat2) * Math.sin(dlon/2) * Math.sin(dlon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  
  const radius = 6371000;
  return c * radius;
}

export function filterGpsAnomalies(
  gpsData: GpsEntry[], 
  options = {
    maxSpeedKmh: 100,         
    maxJumpMeters: 300,       
    stationaryThreshold: 5,   
    windowSize: 3           
  }
): GpsEntry[] {
  if (!gpsData || gpsData.length === 0) {
    return [];
  }

  const processedData = [...gpsData];
  
  processedData.sort((a, b) => {
    const timeA = new Date(a.Time || a._time || 0).getTime();
    const timeB = new Date(b.Time || b._time || 0).getTime();
    return timeA - timeB;
  });

  const result: EnhancedGpsEntry[] = [];

  if (processedData.length > 0) {
    const first: EnhancedGpsEntry = { 
      ...processedData[0], 
      timeDiff: 0, 
      distance: 0, 
      calculatedSpeedKmh: 0, 
      isAnomaly: false 
    };
    result.push(first);
  }

  for (let i = 1; i < processedData.length; i++) {
    const prev = processedData[i-1];
    const current: EnhancedGpsEntry = { ...processedData[i] };
    
    const prevTime = new Date(prev.Time || prev._time || 0).getTime();
    const currentTime = new Date(current.Time || current._time || 0).getTime();
    const timeDiff = (currentTime - prevTime) / 1000;
    
    const distance = haversineDistance(
      prev.latitude, prev.longitude,
      current.latitude, current.longitude
    );
    
    const calculatedSpeedKmh = timeDiff > 0 
      ? (distance / timeDiff) * 3.6 // Convert m/s to km/h
      : 0;
    
    const speedAnomaly = calculatedSpeedKmh > options.maxSpeedKmh;
    const distanceAnomaly = distance > options.maxJumpMeters;
    
    current.timeDiff = timeDiff;
    current.distance = distance;
    current.calculatedSpeedKmh = calculatedSpeedKmh;
    current.isAnomaly = speedAnomaly || distanceAnomaly;
    
    result.push(current);
  }

  let coordGroup = 0;
  if (result.length > 0) {
    result[0].coordGroup = coordGroup;
    
    for (let i = 1; i < result.length; i++) {
      if (result[i].latitude !== result[i-1].latitude || 
          result[i].longitude !== result[i-1].longitude) {
        coordGroup++;
      }
      result[i].coordGroup = coordGroup;
    }
  }

  const groupCounts: Record<number, number> = {};
  result.forEach(point => {
    if (point.coordGroup !== undefined) {
      groupCounts[point.coordGroup] = (groupCounts[point.coordGroup] || 0) + 1;
    }
  });

  result.forEach(point => {
    if (point.coordGroup !== undefined && 
        groupCounts[point.coordGroup] > options.stationaryThreshold) {
      point.isAnomaly = true;
    }
  });

  const filteredData = result
    .filter(point => !point.isAnomaly)
    .map(point => {
      const cleanPoint: GpsEntry = { ...point };
      
      const enhancedPoint = cleanPoint as EnhancedGpsEntry;
      delete enhancedPoint.timeDiff;
      delete enhancedPoint.distance;
      delete enhancedPoint.calculatedSpeedKmh;
      delete enhancedPoint.isAnomaly;
      delete enhancedPoint.coordGroup;
      
      return cleanPoint;
    });

  console.log(`GPS Filter: Removed ${gpsData.length - filteredData.length} anomalies out of ${gpsData.length} points (${((gpsData.length - filteredData.length) / gpsData.length * 100).toFixed(1)}%)`);
  
  return filteredData;
}