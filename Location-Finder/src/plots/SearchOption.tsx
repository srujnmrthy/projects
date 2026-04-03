import React, { useState, useEffect, useMemo } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { Search, X, MapPin, Navigation } from 'lucide-react';

interface CombinedSearchControlProps {
  position?: L.ControlPosition;
  locations?: Record<string, {
    coordinates: [number, number][];
    location_type: string;
    country: string;
    risk: number;
    value_category: string | null;
  }>;
}

const CombinedSearchControl: React.FC<CombinedSearchControlProps> = ({ 
  position = 'bottomright',
  locations = {}
}) => {
  const map = useMap();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'coordinates' | 'geofences'>('coordinates');
  
  // Coordinate search states
  const [coordSearchValue, setCoordSearchValue] = useState('');
  const [coordError, setCoordError] = useState('');
  const [coordMarker, setCoordMarker] = useState<L.Marker | null>(null);
  
  // Geofence search states
  const [geofenceSearchValue, setGeofenceSearchValue] = useState('');
  const [filteredLocations, setFilteredLocations] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  // Get all location names except Baltic_Sea
  const locationNames = useMemo(() => {
    return Object.keys(locations).filter(name => name !== 'Baltic_Sea').sort();
  }, [locations]);

  // Filter locations based on search input
  useEffect(() => {
    if (geofenceSearchValue.trim() === '') {
      setFilteredLocations([]);
      setSelectedIndex(-1);
      return;
    }

    const searchLower = geofenceSearchValue.toLowerCase();
    const filtered = locationNames.filter(name => 
      name.toLowerCase().includes(searchLower)
    ).slice(0, 10);

    setFilteredLocations(filtered);
    setSelectedIndex(-1);
  }, [geofenceSearchValue, locationNames]);

  // Parse various coordinate formats
  const parseCoordinates = (input: string): { lat: number; lng: number } | null => {
    const cleaned = input.trim().replace(/[^\d.,\-\s°'"]/g, '');
    
    // Format 1: "lat, lng" (e.g., "52.5200, 13.4050")
    const decimalPattern = /^(-?\d+\.?\d*),?\s*(-?\d+\.?\d*)$/;
    const decimalMatch = cleaned.match(decimalPattern);
    if (decimalMatch) {
      const lat = parseFloat(decimalMatch[1]);
      const lng = parseFloat(decimalMatch[2]);
      if (isValidCoordinate(lat, lng)) {
        return { lat, lng };
      }
    }

    // Format 2: DMS (e.g., "52°31'12"N 13°24'18"E")
    const dmsPattern = /(\d+)°\s*(\d+)'\s*(\d+(?:\.\d+)?)"?\s*([NS])\s*(\d+)°\s*(\d+)'\s*(\d+(?:\.\d+)?)"?\s*([EW])/i;
    const dmsMatch = cleaned.match(dmsPattern);
    if (dmsMatch) {
      const latDeg = parseInt(dmsMatch[1]);
      const latMin = parseInt(dmsMatch[2]);
      const latSec = parseFloat(dmsMatch[3]);
      const latDir = dmsMatch[4].toUpperCase();
      
      const lngDeg = parseInt(dmsMatch[5]);
      const lngMin = parseInt(dmsMatch[6]);
      const lngSec = parseFloat(dmsMatch[7]);
      const lngDir = dmsMatch[8].toUpperCase();
      
      let lat = latDeg + latMin/60 + latSec/3600;
      let lng = lngDeg + lngMin/60 + lngSec/3600;
      
      if (latDir === 'S') lat = -lat;
      if (lngDir === 'W') lng = -lng;
      
      if (isValidCoordinate(lat, lng)) {
        return { lat, lng };
      }
    }

    // Format 3: Space-separated (e.g., "52.5200 13.4050")
    const spacePattern = /^(-?\d+\.?\d*)\s+(-?\d+\.?\d*)$/;
    const spaceMatch = cleaned.match(spacePattern);
    if (spaceMatch) {
      const lat = parseFloat(spaceMatch[1]);
      const lng = parseFloat(spaceMatch[2]);
      if (isValidCoordinate(lat, lng)) {
        return { lat, lng };
      }
    }

    return null;
  };

  const isValidCoordinate = (lat: number, lng: number): boolean => {
    return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
  };

  const handleCoordSearch = () => {
    setCoordError('');
    
    if (!coordSearchValue.trim()) {
      setCoordError('Please enter coordinates');
      return;
    }

    const coords = parseCoordinates(coordSearchValue);
    
    if (!coords) {
      setCoordError('Invalid coordinate format. Try: "lat, lng" or "52.5200, 13.4050"');
      return;
    }

    // Remove existing marker
    if (coordMarker) {
      map.removeLayer(coordMarker);
    }

    // Add new marker
    const newMarker = L.marker([coords.lat, coords.lng], {
      icon: L.divIcon({
        html: `<div style="background: #ef4444; border: 2px solid white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center;">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
          </svg>
        </div>`,
        className: 'coordinate-search-marker',
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      })
    }).addTo(map);

    newMarker.bindPopup(`
      <div style="color: #1e293b; min-width: 200px;">
        <strong>Searched Location</strong><br/>
        <strong>Lat:</strong> ${coords.lat.toFixed(6)}<br/>
        <strong>Lng:</strong> ${coords.lng.toFixed(6)}<br/>
        <a href="https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}" 
           target="_blank" 
           style="color: #2563eb; text-decoration: underline;">
          Open in Google Maps
        </a>
      </div>
    `).openPopup();

    setCoordMarker(newMarker);
    map.setView([coords.lat, coords.lng], 15);
    setIsOpen(false);
  };

  const calculateBounds = (coordinates: [number, number][]) => {
    if (!coordinates || coordinates.length === 0) return null;
    
    const bounds = L.latLngBounds(
      coordinates.map(coord => [coord[0], coord[1]])
    );
    return bounds;
  };

  const handleGeofenceSelect = (locationName: string) => {
    const location = locations[locationName];
    if (!location || !location.coordinates) return;

    // Clear search
    setGeofenceSearchValue('');
    setFilteredLocations([]);
    setIsOpen(false);

    // Calculate bounds and fit map
    const bounds = calculateBounds(location.coordinates);
    if (bounds) {
      map.fitBounds(bounds, { 
        padding: [50, 50],
        maxZoom: 16
      });

      // Flash the location by temporarily highlighting it
      if (location.coordinates.length === 1) {
        // For single points, create a temporary pulsing circle
        const [lat, lng] = location.coordinates[0];
        const pulseCircle = L.circle([lat, lng], {
          color: '#3b82f6',
          fillColor: '#3b82f6',
          fillOpacity: 0.5,
          radius: 100,
          weight: 3
        }).addTo(map);

        // Animate the pulse
        let radius = 100;
        let growing = true;
        const interval = setInterval(() => {
          if (growing) {
            radius += 10;
            if (radius >= 200) growing = false;
          } else {
            radius -= 10;
            if (radius <= 100) growing = true;
          }
          pulseCircle.setRadius(radius);
        }, 50);

        // Remove after 2 seconds
        setTimeout(() => {
          clearInterval(interval);
          map.removeLayer(pulseCircle);
        }, 2000);
      } else {
        // For polygons, create a temporary highlight
        const highlightPolygon = L.polygon(location.coordinates, {
          color: '#3b82f6',
          weight: 4,
          fillColor: '#3b82f6',
          fillOpacity: 0.3
        }).addTo(map);

        // Flash effect
        let opacity = 0.3;
        let increasing = true;
        const interval = setInterval(() => {
          if (increasing) {
            opacity += 0.05;
            if (opacity >= 0.6) increasing = false;
          } else {
            opacity -= 0.05;
            if (opacity <= 0.1) increasing = true;
          }
          highlightPolygon.setStyle({ fillOpacity: opacity });
        }, 50);

        // Remove after 2 seconds
        setTimeout(() => {
          clearInterval(interval);
          map.removeLayer(highlightPolygon);
        }, 2000);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (activeTab === 'coordinates') {
      if (e.key === 'Enter') {
        handleCoordSearch();
      }
    } else {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < filteredLocations.length - 1 ? prev + 1 : prev
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < filteredLocations.length) {
          handleGeofenceSelect(filteredLocations[selectedIndex]);
        } else if (filteredLocations.length === 1) {
          handleGeofenceSelect(filteredLocations[0]);
        }
      }
    }
    
    if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const clearCoordSearch = () => {
    setCoordSearchValue('');
    setCoordError('');
    if (coordMarker) {
      map.removeLayer(coordMarker);
      setCoordMarker(null);
    }
  };

  useEffect(() => {
    const SearchControl = L.Control.extend({
      options: {
        position: position
      },
      onAdd: function(map: L.Map) {
        const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control search-control-container');
        
        L.DomEvent.disableClickPropagation(container);
        L.DomEvent.disableScrollPropagation(container);
        
        return container;
      }
    });

    const searchControl = new SearchControl();
    map.addControl(searchControl);

    return () => {
      map.removeControl(searchControl);
      if (coordMarker) {
        map.removeLayer(coordMarker);
      }
    };
  }, [map, position, coordMarker]);

  return (
    <div className="search-floating-control" style={{
      position: 'absolute',
      bottom: '10px',
      right: '10px',
      zIndex: 1000,
      pointerEvents: 'auto'
    }}>
      {!isOpen ? (
        <div className="leaflet-bar">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setIsOpen(true);
            }}
            className="search-button"
            title="Search"
            style={{
              backgroundColor: 'white',
              width: '30px',
              height: '30px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none',
              color: '#000',
              border: '1px solid #ccc',
              borderRadius: '4px'
            }}
          >
            <Search size={16} />
          </a>
        </div>
      ) : (
        <div style={{
          backgroundColor: 'white',
          border: '1px solid #ccc',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          padding: '12px',
          minWidth: '320px',
          marginBottom: '40px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '12px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Search size={16} color="#2563eb" />
              <span style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>
                Search
              </span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              style={{
                background: 'none',
                border: 'none',
                color: '#9ca3af',
                cursor: 'pointer',
                padding: '4px'
              }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Tab buttons */}
          <div style={{
            display: 'flex',
            gap: '4px',
            marginBottom: '12px',
            padding: '2px',
            backgroundColor: '#f3f4f6',
            borderRadius: '6px'
          }}>
            <button
              onClick={() => setActiveTab('coordinates')}
              style={{
                flex: 1,
                padding: '6px 12px',
                border: 'none',
                borderRadius: '4px',
                fontSize: '13px',
                fontWeight: '500',
                cursor: 'pointer',
                backgroundColor: activeTab === 'coordinates' ? 'white' : 'transparent',
                color: activeTab === 'coordinates' ? '#2563eb' : '#6b7280',
                boxShadow: activeTab === 'coordinates' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px'
              }}
            >
              <Navigation size={14} />
              Coordinates
            </button>
            <button
              onClick={() => setActiveTab('geofences')}
              style={{
                flex: 1,
                padding: '6px 12px',
                border: 'none',
                borderRadius: '4px',
                fontSize: '13px',
                fontWeight: '500',
                cursor: 'pointer',
                backgroundColor: activeTab === 'geofences' ? 'white' : 'transparent',
                color: activeTab === 'geofences' ? '#2563eb' : '#6b7280',
                boxShadow: activeTab === 'geofences' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px'
              }}
            >
              <MapPin size={14} />
              Geofences
            </button>
          </div>

          {/* Content based on active tab */}
          {activeTab === 'coordinates' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  value={coordSearchValue}
                  onChange={(e) => setCoordSearchValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="52.5200, 13.4050"
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '14px',
                    outline: 'none',
                    color: '#000000',
                    backgroundColor: '#ffffff'
                  }}
                  autoFocus
                />
                <button
                  onClick={handleCoordSearch}
                  style={{
                    padding: '8px 12px',
                    backgroundColor: '#2563eb',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                >
                  Go
                </button>
              </div>
              
              {coordError && (
                <div style={{ color: '#dc2626', fontSize: '12px' }}>{coordError}</div>
              )}
              
              {coordSearchValue && (
                <button
                  onClick={clearCoordSearch}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '12px',
                    color: '#6b7280',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    textAlign: 'left',
                    padding: 0
                  }}
                >
                  Clear search
                </button>
              )}
              
              <div style={{
                marginTop: '4px',
                fontSize: '11px',
                color: '#9ca3af'
              }}>
                Formats: decimal (52.5200, 13.4050) or DMS
              </div>
            </div>
          ) : (
            <div>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  value={geofenceSearchValue}
                  onChange={(e) => setGeofenceSearchValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type geofence name..."
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '4px',
                    fontSize: '14px',
                    outline: 'none',
                    color: '#000000',
                    backgroundColor: '#ffffff'
                  }}
                  autoFocus
                />
                
                {geofenceSearchValue && (
                  <button
                    onClick={() => {
                      setGeofenceSearchValue('');
                      setFilteredLocations([]);
                    }}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#9ca3af',
                      cursor: 'pointer',
                      padding: '4px'
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {filteredLocations.length > 0 && (
                <div style={{
                  marginTop: '8px',
                  maxHeight: '200px',
                  overflowY: 'auto',
                  border: '1px solid #e5e7eb',
                  borderRadius: '4px'
                }}>
                  {filteredLocations.map((name, index) => {
                    const location = locations[name];
                    return (
                      <div
                        key={name}
                        onClick={() => handleGeofenceSelect(name)}
                        onMouseEnter={() => setSelectedIndex(index)}
                        style={{
                          padding: '8px 12px',
                          cursor: 'pointer',
                          backgroundColor: selectedIndex === index ? '#f3f4f6' : 'white',
                          borderBottom: index < filteredLocations.length - 1 ? '1px solid #f3f4f6' : 'none',
                          transition: 'background-color 0.15s'
                        }}
                      >
                        <div style={{ fontSize: '14px', color: '#111827', fontWeight: '500' }}>
                          {name}
                        </div>
                        <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
                          {location.location_type} • {location.country}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {geofenceSearchValue && filteredLocations.length === 0 && (
                <div style={{
                  marginTop: '8px',
                  padding: '12px',
                  textAlign: 'center',
                  color: '#9ca3af',
                  fontSize: '14px'
                }}>
                  No geofences found
                </div>
              )}

              <div style={{
                marginTop: '8px',
                fontSize: '11px',
                color: '#9ca3af'
              }}>
                {locationNames.length} geofences available
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CombinedSearchControl;