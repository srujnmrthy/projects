import React, { useMemo } from 'react';
import { Marker, Popup, CircleMarker, FeatureGroup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { TraceLayerProps, GpsEntry } from 'types/gps';
import { filterGpsAnomalies } from '@/utils/gps/gpsFilter';
import { filterGpsPointsForDisplay, getFilterDescription } from '@/utils/gps/GpspointFilter';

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

// Extended props interface to include detailed plot option
interface ExtendedTraceLayerProps extends TraceLayerProps {
  isDetailedPlot?: boolean;
}

const TraceLayer: React.FC<ExtendedTraceLayerProps> = ({
  gpsEntries,
  selectedTrailer,
  startDate, 
  endDate,
  isGpsQueryActive = false,
  filterGpsData = false,
  isDetailedPlot = false
}) => {
  const processedData = useMemo(() => {
    if (!gpsEntries.length) {
      console.log('No GPS entries provided');
      console.log("TraceLayer received props:", {
        entriesCount: gpsEntries.length,
        selectedTrailer,
        startDate, 
        endDate,   
        filterGpsData,
        isDetailedPlot
      });
      return null;
    }
  
    console.log(`Processing ${gpsEntries.length} GPS entries in TraceLayer`);
    console.log(`Detailed plot mode: ${isDetailedPlot ? 'enabled' : 'disabled'}`);
    
    // Count entries by date to verify multi-day data is present
    const dateCounts: Record<string, number> = {};
    gpsEntries.forEach(entry => {
      const date = (entry.Time || '').split('T')[0];
      dateCounts[date] = (dateCounts[date] || 0) + 1;
    });
    console.log('Entries by date in TraceLayer:', dateCounts);
  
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
        (sortedEntries.length > 0 ? (sortedEntries[0].trailer || sortedEntries[0].Client_ID || 'unknown') : 'unknown');
      
      groupedEntries[`trailer_${trailerId}`] = sortedEntries;
    }

    const groupColors = Object.keys(groupedEntries).reduce((acc, group) => {
      acc[group] = generateColor();
      return acc;
    }, {} as Record<string, string>);

    // Log the processed data structure
    console.log(`TraceLayer grouped ${Object.keys(groupedEntries).length} routes, total entries: ${sortedEntries.length}`);
    
    // Log filtering information for each group
    Object.entries(groupedEntries).forEach(([groupKey, entries]) => {
      const filterDesc = getFilterDescription({ 
        totalPoints: entries.length, 
        isDetailedPlot 
      });
      console.log(`${groupKey}: ${filterDesc}`);
    });
    
    return {
      groupedEntries,
      groupColors
    };
  }, [gpsEntries, isGpsQueryActive, selectedTrailer, filterGpsData, isDetailedPlot]);

  if (!processedData) return null;
  const { groupedEntries, groupColors } = processedData;

  return (
    <FeatureGroup>
      {Object.entries(groupedEntries).map(([groupKey, entries]) => {
        const routeColor = groupColors[groupKey];
        const lineCoordinates = entries.map(entry => [
          entry.latitude,
          entry.longitude
        ] as [number, number]);

        const firstEntry = entries[0];
        const lastEntry = entries[entries.length - 1];
        
        const deviceInfo = firstEntry.device_id || '';
        const trailerInfo = firstEntry.trailer || firstEntry.Client_ID;
        
        const getTimeString = (entry: GpsEntry) => {
          const timeValue = entry.Time || entry._time;
          return timeValue ? new Date(timeValue).toLocaleString() : 'Unknown';
        };

        // Use the new filtering utility
        const filteredPoints = filterGpsPointsForDisplay(entries, {
          totalPoints: entries.length,
          isDetailedPlot
        });

        return (
          <React.Fragment key={groupKey}>
            {/* Create the route line */}
            <Polyline
              positions={lineCoordinates}
              pathOptions={{
                color: routeColor,
                weight: 3,
                opacity: 0.7
              }}
            />

            {/* Start marker - ONE per group */}
            <Marker
              position={[firstEntry.latitude, firstEntry.longitude]}
              icon={startIcon}
            >
              <Popup>
                <div className="text-slate-900">
                  <strong>Start:</strong> {getTimeString(firstEntry)}<br />
                  {deviceInfo && <><strong>Device:</strong> {deviceInfo}<br /></>}
                  <strong>Coordinates:</strong> {firstEntry.latitude.toFixed(6)}, {firstEntry.longitude.toFixed(6)}<br />
                  <div className="text-xs text-gray-600 mt-1">
                    {getFilterDescription({ totalPoints: entries.length, isDetailedPlot })}
                  </div>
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

            {/* End marker - ONE per group */}
            <Marker
              position={[lastEntry.latitude, lastEntry.longitude]}
              icon={endIcon}
            >
              <Popup>
                <div className="text-slate-900">
                  <strong>End:</strong> {getTimeString(lastEntry)}<br />
                  {deviceInfo && <><strong>Device:</strong> {deviceInfo}<br /></>}
                  <strong>Coordinates:</strong> {lastEntry.latitude.toFixed(6)}, {lastEntry.longitude.toFixed(6)}<br />
                  <div className="text-xs text-gray-600 mt-1">
                    {getFilterDescription({ totalPoints: entries.length, isDetailedPlot })}
                  </div>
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

            {/* Point markers along the route - using new filtering logic */}
            {filteredPoints.map(({ entry, originalIndex }) => {
              const speed = entry.speed ?? entry.speedInKmh ?? 0;  
              const isStandingStill = speed < 4;

              return (
                <CircleMarker
                  key={`${entry.Time || entry._time || originalIndex}-${originalIndex}`}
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
                      {!isDetailedPlot && (
                        <div className="text-xs text-gray-600 mt-1">
                          Point {originalIndex + 1} of {entries.length}
                        </div>
                      )}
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

export default React.memo(TraceLayer);