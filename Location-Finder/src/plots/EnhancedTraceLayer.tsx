import React, { useMemo, useEffect, useState } from 'react';
import { Marker, Popup, CircleMarker, FeatureGroup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { TraceLayerProps, GpsEntry } from 'types/gps';
import { filterGpsAnomalies } from '@/utils/gps/gpsFilter';

const generateColor = () => {
  let r = Math.floor(Math.random() * 200);
  let g = Math.floor(Math.random() * 200);
  let b = Math.floor(Math.random() * 200);
  
  if (Math.min(r, g, b) > 100) {
    const darkest = Math.floor(Math.random() * 3);
    if (darkest === 0) r = Math.floor(Math.random() * 100);
    else if (darkest === 1) g = Math.floor(Math.random() * 100);
    else b = Math.floor(Math.random() * 100);
  }
  
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
};

const startIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const endIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const getGoogleMapsUrl = (lat: number, lng: number) => {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
};

// Enhanced distance calculation with caching
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

// Advanced point filtering with multiple strategies
const filterPointsAdvanced = (
  entries: GpsEntry[], 
  zoomLevel: number, 
  bounds?: L.LatLngBounds,
  maxPoints: number = 500
): GpsEntry[] => {
  if (entries.length <= 2) return entries;

  // Strategy 1: Zoom-based minimum distance filtering
  const getMinDistance = (zoom: number): number => {
    if (zoom >= 17) return 0.005; // Very close zoom - 5m minimum
    if (zoom >= 15) return 0.01;  // Close zoom - 10m minimum
    if (zoom >= 13) return 0.05;  // Medium zoom - 50m minimum
    if (zoom >= 11) return 0.1;   // Far zoom - 100m minimum
    if (zoom >= 9) return 0.5;    // Very far zoom - 500m minimum
    return 1.0; // Extremely far zoom - 1km minimum
  };

  // Strategy 2: Viewport filtering first (most performance critical)
  let viewportEntries = entries;
  if (bounds) {
    const boundsExpanded = bounds.pad(0.1); // Add 10% padding for smooth panning
    viewportEntries = entries.filter(entry => 
      boundsExpanded.contains([entry.latitude, entry.longitude])
    );
    
    // If viewport filtering reduces points significantly, we can be less aggressive with other filters
    if (viewportEntries.length < maxPoints * 0.5) {
      maxPoints = Math.max(maxPoints, viewportEntries.length);
    }
  }

  // Strategy 3: Time-based intelligent sampling for long routes
  const getTimeSamplingInterval = (entryCount: number, zoom: number): number => {
    if (zoom >= 15) return 1; // Show all points at high zoom
    if (entryCount <= 100) return 1;
    if (entryCount <= 500) return Math.max(1, Math.floor(entryCount / 200));
    if (entryCount <= 1000) return Math.max(1, Math.floor(entryCount / 300));
    return Math.max(1, Math.floor(entryCount / 400));
  };

  const timeInterval = getTimeSamplingInterval(viewportEntries.length, zoomLevel);
  let timeFilteredEntries = viewportEntries;
  
  if (timeInterval > 1) {
    timeFilteredEntries = viewportEntries.filter((_, index) => 
      index === 0 || 
      index === viewportEntries.length - 1 || 
      index % timeInterval === 0
    );
  }

  // Strategy 4: Distance-based filtering
  const minDistance = getMinDistance(zoomLevel);
  const result: GpsEntry[] = [timeFilteredEntries[0]]; // Always include first point

  for (let i = 1; i < timeFilteredEntries.length - 1; i++) {
    const currentEntry = timeFilteredEntries[i];
    const lastIncluded = result[result.length - 1];

    const distance = calculateDistance(
      lastIncluded.latitude,
      lastIncluded.longitude,
      currentEntry.latitude,
      currentEntry.longitude
    );

    // Strategy 5: Speed-based importance (keep important points like stops)
    const speed = currentEntry.speed ?? currentEntry.speedInKmh ?? 0;
    const isSignificantSpeedChange = (() => {
      if (i > 0 && i < timeFilteredEntries.length - 1) {
        const prevSpeed = timeFilteredEntries[i-1].speed ?? timeFilteredEntries[i-1].speedInKmh ?? 0;
        const nextSpeed = timeFilteredEntries[i+1].speed ?? timeFilteredEntries[i+1].speedInKmh ?? 0;
        return Math.abs(speed - prevSpeed) > 10 || Math.abs(speed - nextSpeed) > 10;
      }
      return false;
    })();

    const isStandingStill = speed < 4;
    const isImportantPoint = isStandingStill || isSignificantSpeedChange;

    // Include point if it meets distance criteria OR is important
    if (distance >= minDistance || isImportantPoint) {
      result.push(currentEntry);
    }
  }

  // Always include last point
  if (timeFilteredEntries.length > 1) {
    const lastEntry = timeFilteredEntries[timeFilteredEntries.length - 1];
    if (result[result.length - 1] !== lastEntry) {
      result.push(lastEntry);
    }
  }

  // Strategy 6: Final count-based sampling if still too many points
  if (result.length > maxPoints) {
    const step = Math.ceil(result.length / maxPoints);
    const finalResult = [result[0]]; // Always include first
    
    for (let i = step; i < result.length - 1; i += step) {
      finalResult.push(result[i]);
    }
    
    if (result.length > 1) {
      finalResult.push(result[result.length - 1]); // Always include last
    }
    
    return finalResult;
  }

  return result;
};

// Performance monitoring hook
const usePerformanceMonitor = (pointCount: number, filteredCount: number) => {
  useEffect(() => {
    const reduction = pointCount > 0 ? ((pointCount - filteredCount) / pointCount * 100).toFixed(1) : '0';
    console.log(`GPS Performance: ${pointCount} → ${filteredCount} points (${reduction}% reduction)`);
  }, [pointCount, filteredCount]);
};

interface EnhancedTraceLayerProps extends TraceLayerProps {
  maxPointsToRender?: number;
  enableZoomFiltering?: boolean;
  enableViewportFiltering?: boolean;
  performanceMode?: 'balanced' | 'performance' | 'quality';
  debounceMs?: number;
}

const EnhancedTraceLayer: React.FC<EnhancedTraceLayerProps> = ({
  gpsEntries,
  selectedTrailer,
  isGpsQueryActive = false,
  filterGpsData = false,
  maxPointsToRender = 500,
  enableZoomFiltering = true,
  enableViewportFiltering = true,
  performanceMode = 'balanced',
  debounceMs = 150
}) => {
  const map = useMap();
  const [zoomLevel, setZoomLevel] = useState(map.getZoom());
  const [mapBounds, setMapBounds] = useState(map.getBounds());
  const [isMapMoving, setIsMapMoving] = useState(false);

  // Performance mode adjustments
  const getPerformanceSettings = (mode: string) => {
    switch (mode) {
      case 'performance':
        return { maxPoints: 200, debounce: 50 };
      case 'quality':
        return { maxPoints: 1000, debounce: 300 };
      default:
        return { maxPoints: maxPointsToRender, debounce: debounceMs };
    }
  };

  const { maxPoints, debounce } = getPerformanceSettings(performanceMode);

  // Debounced map event handlers for better performance
  useEffect(() => {
    let zoomTimeoutId: NodeJS.Timeout | null = null;
    let moveTimeoutId: NodeJS.Timeout | null = null;

    const handleZoomStart = () => setIsMapMoving(true);
    const handleMoveStart = () => setIsMapMoving(true);
    
    const handleZoomEnd = () => {
      if (zoomTimeoutId) clearTimeout(zoomTimeoutId);
      zoomTimeoutId = setTimeout(() => {
        setZoomLevel(map.getZoom());
        setIsMapMoving(false);
      }, debounce);
    };
    
    const handleMoveEnd = () => {
      if (moveTimeoutId) clearTimeout(moveTimeoutId);
      moveTimeoutId = setTimeout(() => {
        setMapBounds(map.getBounds());
        setIsMapMoving(false);
      }, debounce);
    };

    map.on('zoomstart', handleZoomStart);
    map.on('movestart', handleMoveStart);
    map.on('zoomend', handleZoomEnd);
    map.on('moveend', handleMoveEnd);

    return () => {
      if (zoomTimeoutId) clearTimeout(zoomTimeoutId);
      if (moveTimeoutId) clearTimeout(moveTimeoutId);
      map.off('zoomstart', handleZoomStart);
      map.off('movestart', handleMoveStart);
      map.off('zoomend', handleZoomEnd);
      map.off('moveend', handleMoveEnd);
    };
  }, [map, debounce]);

  const processedData = useMemo(() => {
    if (!gpsEntries.length) {
      console.log('No GPS entries provided');
      return null;
    }
  
    console.log(`Processing ${gpsEntries.length} GPS entries in EnhancedTraceLayer`);
    
    let entriesForProcessing = [...gpsEntries];
    if (filterGpsData) {
      entriesForProcessing = filterGpsAnomalies(entriesForProcessing);
      console.log(`Applied GPS filter, ${entriesForProcessing.length} points remaining`);
    }

    const groupedEntries: Record<string, GpsEntry[]> = {};

    const sortedEntries = [...entriesForProcessing].sort((a, b) => {
      const timeA = new Date(a.Time || a._time || 0).getTime();
      const timeB = new Date(b.Time || b._time || 0).getTime();
      return timeA - timeB;
    });

    if (isGpsQueryActive) {
      const deviceIds = new Set<string>();
      sortedEntries.forEach(entry => {
        const deviceId = String(entry.device_id || 'unknown');
        deviceIds.add(deviceId);
      });

      deviceIds.forEach(deviceId => {
        const deviceEntries = sortedEntries.filter(
          e => String(e.device_id || 'unknown') === deviceId
        );
        if (deviceEntries.length > 0) {
          groupedEntries[`device_${deviceId}`] = deviceEntries;
        }
      });
    } else {
      const trailerId = selectedTrailer || 
        (sortedEntries.length > 0 ? (sortedEntries[0].trailer || 'unknown') : 'unknown');
      
      groupedEntries[`trailer_${trailerId}`] = sortedEntries;
    }

    const groupColors = Object.keys(groupedEntries).reduce((acc, group) => {
      acc[group] = generateColor();
      return acc;
    }, {} as Record<string, string>);

    console.log(`EnhancedTraceLayer grouped ${Object.keys(groupedEntries).length} routes, zoom: ${zoomLevel}, moving: ${isMapMoving}`);
    
    return {
      groupedEntries,
      groupColors
    };
  }, [gpsEntries, isGpsQueryActive, selectedTrailer, filterGpsData, zoomLevel, isMapMoving]);

  // Memoize filtered entries with performance data
  const { filteredGroupedEntries, stats } = useMemo(() => {
    if (!processedData) return { filteredGroupedEntries: {}, stats: { totalOriginal: 0, totalFiltered: 0 } };

    const result: Record<string, GpsEntry[]> = {};
    let totalOriginal = 0;
    let totalFiltered = 0;

    Object.entries(processedData.groupedEntries).forEach(([groupKey, entries]) => {
      totalOriginal += entries.length;
      
      let filteredEntries = entries;
      
      if (enableZoomFiltering || enableViewportFiltering) {
        filteredEntries = filterPointsAdvanced(
          entries, 
          zoomLevel, 
          enableViewportFiltering ? mapBounds : undefined,
          maxPoints
        );
      } else if (entries.length > maxPoints) {
        // Simple sampling fallback
        const step = Math.ceil(entries.length / maxPoints);
        filteredEntries = [entries[0]];
        for (let i = step; i < entries.length - 1; i += step) {
          filteredEntries.push(entries[i]);
        }
        if (entries.length > 1) {
          filteredEntries.push(entries[entries.length - 1]);
        }
      }

      totalFiltered += filteredEntries.length;
      result[groupKey] = filteredEntries;
    });

    return { filteredGroupedEntries: result, stats: { totalOriginal, totalFiltered } };
  }, [processedData, zoomLevel, mapBounds, enableZoomFiltering, enableViewportFiltering, maxPoints]);

  // Log performance metrics after render
  usePerformanceMonitor(stats.totalOriginal, stats.totalFiltered);

  if (!processedData) return null;
  const { groupedEntries, groupColors } = processedData;

  // Don't render markers during map movement for better performance
  if (isMapMoving && performanceMode === 'performance') {
    return (
      <FeatureGroup>
        {Object.entries(groupedEntries).map(([groupKey, entries]) => {
          const routeColor = groupColors[groupKey];
          const lineCoordinates = (entries as GpsEntry[]).map(entry => [
            entry.latitude,
            entry.longitude
          ] as [number, number]);

          return (
            <Polyline
              key={`${groupKey}-line-only`}
              positions={lineCoordinates}
              pathOptions={{
                color: routeColor,
                weight: 3,
                opacity: 0.7
              }}
            />
          );
        })}
      </FeatureGroup>
    );
  }

  return (
    <FeatureGroup>
      {Object.entries(filteredGroupedEntries).map(([groupKey, filteredEntries]) => {
        const routeColor = groupColors[groupKey];
        const originalEntries = groupedEntries[groupKey] as GpsEntry[];
        
        const lineCoordinates = originalEntries.map(entry => [
          entry.latitude,
          entry.longitude
        ] as [number, number]);

        const firstEntry = originalEntries[0];
        const lastEntry = originalEntries[originalEntries.length - 1];
        
        const deviceInfo = firstEntry.device_id || '';
        const trailerInfo = firstEntry.trailer || 'unknown';
        
        const getTimeString = (entry: GpsEntry) => {
          const timeValue = entry.Time || entry._time;
          return timeValue ? new Date(timeValue).toLocaleString() : 'Unknown';
        };

        return (
          <React.Fragment key={groupKey}>
            {/* Route line - always use full data for smooth visualization */}
            <Polyline
              positions={lineCoordinates}
              pathOptions={{
                color: routeColor,
                weight: 3,
                opacity: 0.7
              }}
            />

            {/* Start marker */}
            <Marker
              position={[firstEntry.latitude, firstEntry.longitude]}
              icon={startIcon}
            >
              <Popup>
                <div className="text-slate-900">
                  <strong>Start:</strong> {getTimeString(firstEntry)}<br />
                  {deviceInfo && <><strong>Device:</strong> {deviceInfo}<br /></>}
                  <strong>ID:</strong> {trailerInfo}<br />
                  <strong>Coordinates:</strong> {firstEntry.latitude.toFixed(6)}, {firstEntry.longitude.toFixed(6)}<br />
                  <a 
                    href={getGoogleMapsUrl(firstEntry.latitude, firstEntry.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 underline mt-2 inline-block"
                  >
                    Open in Google Maps
                  </a>
                </div>
              </Popup>
            </Marker>

            {/* End marker */}
            <Marker
              position={[lastEntry.latitude, lastEntry.longitude]}
              icon={endIcon}
            >
              <Popup>
                <div className="text-slate-900">
                  <strong>End:</strong> {getTimeString(lastEntry)}<br />
                  {deviceInfo && <><strong>Device:</strong> {deviceInfo}<br /></>}
                  <strong>ID:</strong> {trailerInfo}<br />
                  <strong>Coordinates:</strong> {lastEntry.latitude.toFixed(6)}, {lastEntry.longitude.toFixed(6)}<br />
                  <a 
                    href={getGoogleMapsUrl(lastEntry.latitude, lastEntry.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 underline mt-2 inline-block"
                  >
                    Open in Google Maps
                  </a>
                </div>
              </Popup>
            </Marker>

            {/* Filtered point markers */}
            {filteredEntries.map((entry, idx) => {
              // Skip start/end markers
              if (idx === 0 || idx === filteredEntries.length - 1) return null;

              const speed = entry.speed ?? entry.speedInKmh ?? 0;  
              const isStandingStill = speed < 4;

              return (
                <CircleMarker
                  key={`${entry.Time || entry._time || idx}-${idx}`}
                  center={[entry.latitude, entry.longitude]}
                  radius={isStandingStill ? 4 : 3}
                  pathOptions={{
                    color: isStandingStill ? '#dc2626' : routeColor,
                    weight: isStandingStill ? 1 : 2,
                    fillColor: isStandingStill ? '#dc2626' : routeColor,
                    fillOpacity: isStandingStill ? 0.9 : 0.7
                  }}
                >
                  <Popup>
                    <div className="text-slate-900">
                      <strong>Time:</strong> {getTimeString(entry)}<br />
                      {deviceInfo && <><strong>Device:</strong> {deviceInfo}<br /></>}
                      <strong>ID:</strong> {trailerInfo}<br />
                      <strong>Coordinates:</strong> {entry.latitude.toFixed(6)}, {entry.longitude.toFixed(6)}<br />
                      <strong>Speed:</strong> {speed.toFixed(1)} km/h<br />
                      <a 
                        href={getGoogleMapsUrl(entry.latitude, entry.longitude)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 underline mt-2 inline-block"
                      >
                        Open in Google Maps
                      </a>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </React.Fragment>
        );
      })}
    </FeatureGroup>
  );
};

export default React.memo(EnhancedTraceLayer);