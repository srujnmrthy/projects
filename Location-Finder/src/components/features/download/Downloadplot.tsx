import React from 'react';
import { Download } from 'lucide-react';

// Local type definitions to avoid import issues
interface GpsEntry {
  Time: string;
  _time?: string; 
  latitude: number;
  longitude: number;
  speed?: number;
  speedInKmh?: number;
  device_id?: string;
  trailer?: string;
}

interface LocationData {
  coordinates: [number, number][];
  location_type: string;
  country: string;
  risk: number;
  value_category: string | null;
}

interface DownloadRouteProps {
  gpsEntries: GpsEntry[];
  selectedTrailer: string | null;
  deviceName: string | null;
  dataTimeRange: {start: Date, end: Date} | null;
  isGpsQueryActive: boolean;
  filterGpsData: boolean;
  locations?: Record<string, LocationData>;
}

const DownloadRouteAsHTML: React.FC<DownloadRouteProps> = ({
  gpsEntries,
  selectedTrailer,
  deviceName,
  dataTimeRange,
  filterGpsData,
  locations = {}
}) => {
  const generateHTMLFile = () => {
    if (!gpsEntries || gpsEntries.length === 0) {
      alert('No GPS data to download');
      return;
    }

    // Sort entries by time
    const sortedEntries = [...gpsEntries].sort((a, b) => {
      const timeA = new Date(a.Time || a._time || 0).getTime();
      const timeB = new Date(b.Time || b._time || 0).getTime();
      return timeA - timeB;
    });

    // Calculate bounds for the map
    const lats = sortedEntries.map(entry => entry.latitude);
    const lngs = sortedEntries.map(entry => entry.longitude);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;

    // Generate route coordinates for Leaflet
    const routeCoordinates = sortedEntries.map(entry => 
      `[${entry.latitude}, ${entry.longitude}]`
    ).join(', ');

    // Generate markers data
    const markersData = sortedEntries.map((entry, index) => {
      const speed = entry.speed ?? entry.speedInKmh ?? 0;
      const timeValue = entry.Time || entry._time;
      const timeString = timeValue ? new Date(timeValue).toLocaleString() : 'Unknown';
      const deviceInfo = entry.device_id || '';
      const trailerInfo = entry.trailer || selectedTrailer || deviceName;
      
      return {
        lat: entry.latitude,
        lng: entry.longitude,
        time: timeString,
        speed: speed.toFixed(1),
        device: deviceInfo,
        trailer: trailerInfo,
        isFirst: index === 0,
        isLast: index === sortedEntries.length - 1
      };
    });

    // Generate geofences data
    const geofencesData = Object.entries(locations)
      .filter(([name]) => name !== 'Baltic_Sea')
      .map(([name, data]) => ({
        name,
        coordinates: data.coordinates,
        category: data.location_type,
        country: data.country,
        risk: data.risk,
        isSinglePoint: data.coordinates.length === 1
      }));

    // Create filename
    const identifier = deviceName || selectedTrailer || 'route';
    const dateStr = dataTimeRange ? 
      `_${dataTimeRange.start.toISOString().split('T')[0]}_to_${dataTimeRange.end.toISOString().split('T')[0]}` : 
      `_${new Date().toISOString().split('T')[0]}`;
    const filename = `gps_route_${identifier}${dateStr}.html`;

    // Generate the HTML content
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>GPS Route - ${identifier}</title>
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
    <style>
        body {
            margin: 0;
            padding: 0;
            font-family: Arial, sans-serif;
            background-color: #1e293b;
            color: white;
        }
        
        .header {
            background-color: #334155;
            padding: 8px 15px;
            border-bottom: 1px solid #475569;
        }
        
        .info {
            margin: 0;
            font-size: 13px;
            color: #cbd5e1;
        }
        
        #map {
            height: calc(100vh - 50px);
            width: 100%;
        }
        
        .leaflet-popup-content {
            color: #1e293b;
        }
        
        .google-maps-link {
            color: #3b82f6;
            text-decoration: underline;
            margin-top: 8px;
            display: inline-block;
        }
        
        .google-maps-link:hover {
            color: #1d4ed8;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="info">
            <strong>Route:</strong> ${identifier} | 
            <strong>Data Points:</strong> ${sortedEntries.length} | 
            <strong>Geofences:</strong> ${geofencesData.length}${dataTimeRange ? ` | <strong>Period:</strong> ${dataTimeRange.start.toLocaleString()} - ${dataTimeRange.end.toLocaleString()}` : ` | <strong>Generated:</strong> ${new Date().toLocaleString()}`}${filterGpsData ? ' | <strong>Filtered Data</strong>' : ''}
        </div>
    </div>
    
    <div id="map"></div>

    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
    <script>
        // Initialize the map
        const map = L.map('map').setView([${centerLat}, ${centerLng}], 10);
        
        // Add tile layers
        const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 20
        });
        
        const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles © Esri — Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
            maxZoom: 20
        });
        
        // Add default layer
        osmLayer.addTo(map);
        
        // Add layer control
        const baseMaps = {
            "OpenStreetMap": osmLayer,
            "Satellite": satelliteLayer
        };
        L.control.layers(baseMaps).addTo(map);
        
        // Route coordinates
        const routeCoords = [${routeCoordinates}];
        
        // Geofences data
        const geofencesData = ${JSON.stringify(geofencesData)};
        
        // Add geofences FIRST (so they render below GPS route)
        geofencesData.forEach((geofence) => {
            if (geofence.isSinglePoint) {
                // Single point geofence as circle
                const coord = geofence.coordinates[0];
                L.circle([coord[0], coord[1]], {
                    color: 'red',
                    fillColor: 'red',
                    fillOpacity: 0.4,
                    weight: 1,
                    radius: 500  // 500 meter radius for visibility
                }).bindPopup(\`
                    <div>
                        <strong>\${geofence.name}</strong><br/>
                        <strong>Type:</strong> \${geofence.category}<br/>
                        <strong>Country:</strong> \${geofence.country}<br/>
                        <a href="https://www.google.com/maps/search/?api=1&query=\${coord[0]},\${coord[1]}" 
                           target="_blank" class="google-maps-link">
                            Open in Google Maps
                        </a>
                    </div>
                \`).addTo(map);
            } else {
                // Polygon geofence
                const polygonCoords = geofence.coordinates.map(coord => [coord[0], coord[1]]);
                
                // Calculate center for popup positioning
                let centerLat = 0, centerLng = 0;
                geofence.coordinates.forEach(coord => {
                    centerLat += coord[0];
                    centerLng += coord[1];
                });
                centerLat /= geofence.coordinates.length;
                centerLng /= geofence.coordinates.length;
                
                L.polygon(polygonCoords, {
                    color: 'blue',
                    weight: 2,
                    fillColor: 'blue',
                    fillOpacity: 0.2
                }).bindPopup(\`
                    <div>
                        <strong>\${geofence.name}</strong><br/>
                        <strong>Type:</strong> \${geofence.category}<br/>
                        <strong>Country:</strong> \${geofence.country}<br/>
                        <a href="https://www.google.com/maps/search/?api=1&query=\${centerLat},\${centerLng}" 
                           target="_blank" class="google-maps-link">
                            Open in Google Maps
                        </a>
                    </div>
                \`).addTo(map);
            }
        });
        
        // Draw the GPS route AFTER geofences (so it renders on top)
        const routeLine = L.polyline(routeCoords, {
            color: '#ef4444',
            weight: 3,
            opacity: 0.8
        }).addTo(map);
        
        // Markers data
        const markersData = ${JSON.stringify(markersData)};
        
        // Custom icons
        const startIcon = L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });
        
        const endIcon = L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });
        
        // Add markers
        markersData.forEach((markerData, index) => {
            let icon = null;
            let markerType = 'Route Point';
            
            if (markerData.isFirst) {
                icon = startIcon;
                markerType = 'Start Point';
            } else if (markerData.isLast) {
                icon = endIcon;
                markerType = 'End Point';
            }
            
            const popupContent = \`
                <div>
                    <strong>\${markerType}</strong><br/>
                    <strong>Time:</strong> \${markerData.time}<br/>
                    \${markerData.device ? \`<strong>Device:</strong> \${markerData.device}<br/>\` : ''}
                    <strong>ID:</strong> \${markerData.trailer}<br/>
                    <strong>Coordinates:</strong> \${markerData.lat.toFixed(6)}, \${markerData.lng.toFixed(6)}<br/>
                    <strong>Speed:</strong> \${markerData.speed} km/h<br/>
                    <a href="https://www.google.com/maps/search/?api=1&query=\${markerData.lat},\${markerData.lng}" 
                       target="_blank" class="google-maps-link">
                        Open in Google Maps
                    </a>
                </div>
            \`;
            
            if (icon) {
                L.marker([markerData.lat, markerData.lng], { icon: icon })
                    .bindPopup(popupContent)
                    .addTo(map);
            } else if (index % 10 === 0) { // Show every 10th point as a circle marker
                const isStandingStill = parseFloat(markerData.speed) < 4;
                L.circleMarker([markerData.lat, markerData.lng], {
                    radius: isStandingStill ? 4 : 3,
                    color: isStandingStill ? '#dc2626' : '#ef4444',
                    weight: isStandingStill ? 1 : 2,
                    fillColor: isStandingStill ? '#dc2626' : '#ef4444',
                    fillOpacity: isStandingStill ? 0.9 : 0.7
                }).bindPopup(popupContent).addTo(map);
            }
        });
        
        // Fit map to bounds including both route and geofences
        const allBounds = [];
        
        // Add route bounds
        if (routeCoords.length > 0) {
            routeCoords.forEach(coord => allBounds.push(coord));
        }
        
        // Add geofence bounds
        geofencesData.forEach(geofence => {
            geofence.coordinates.forEach(coord => allBounds.push([coord[0], coord[1]]));
        });
        
        if (allBounds.length > 0) {
            const bounds = L.latLngBounds(allBounds);
            map.fitBounds(bounds, { padding: [20, 20] });
        } else if (routeCoords.length > 0) {
            map.fitBounds(routeLine.getBounds(), { padding: [20, 20] });
        }
        
        // Add scale control
        L.control.scale().addTo(map);
        
        console.log('GPS Route loaded with', markersData.length, 'data points and', geofencesData.length, 'geofences');
    </script>
</body>
</html>`;

    // Create and download the file
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const isDisabled = !gpsEntries || gpsEntries.length === 0;

  return (
    <button
      onClick={generateHTMLFile}
      disabled={isDisabled}
      className={`
        w-full flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium
        ${isDisabled 
          ? 'bg-slate-600 text-slate-400 cursor-not-allowed' 
          : 'bg-green-600 hover:bg-green-700 text-white cursor-pointer'
        }
        transition-colors duration-200
      `}
      title={isDisabled ? 'No GPS data to download' : 'Download route as HTML file'}
    >
      <Download className="h-4 w-4" />
      Download Route as HTML
    </button>
  );
};

export default DownloadRouteAsHTML;