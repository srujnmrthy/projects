'use client'
import { useState } from 'react';
import dynamic from 'next/dynamic';
import DataUploadDialog from '@/components/features/data-upload/DataUploadDialog';
import { Map, AlertCircle, Download } from 'lucide-react';
import { GpsEntry, GeofenceData, GPSPointArray } from 'types/gps';
import { useGeofences } from '@/hooks/useGeofences';
import { useLocations } from '@/hooks/useLocations';
import { useDevices } from '@/hooks/useDevices';
import { toast } from '@/components/ui/use-toast';
import FilterSection from '@/components/features/filter/FilterSection';
import GpsQuerySection from '@/components/features/gps-query/GpsQuerySection';
import { locationService } from '@/services/location/LocationService';
import { formatLocationName, extractCustomerName } from '@/utils/location/locationUtils';
import DeleteConfirmDialog from '@/components/features/geofence/Deleteconfirm';
import GpsFilterToggle from '@/components/features/filter/GpsFilterToggle';
import DownloadRouteAsHTML from '@/components/features/download/Downloadplot';
import { Layer } from 'leaflet';

interface GpsApiResponse {
  success: boolean;
  data?: GpsEntry[];
  date_range?: {
    start: string;
    end: string;
    points_count: number;
  };
  detail?: string;
  error?: string;
}

const LocationMap = dynamic(() => import('@/plots/Map'), { 
  ssr: false 
});

export default function Home() {
  const [gpsEntries, setGpsEntries] = useState<GpsEntry[]>([]);
  const [uniqueTrailers, setUniqueTrailers] = useState<string[]>([]);
  const [selectedTrailer, setSelectedTrailer] = useState<string | null>(null);
  const [selectedStartDate, setSelectedStartDate] = useState<Date | null>(null); 
  const [selectedEndDate, setSelectedEndDate] = useState<Date | null>(null); 
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filePath, setFilePath] = useState<string | null>(null);
  const [availableDates, setAvailableDates] = useState<Record<string, string[]>>({});
  const [filterGpsData, setFilterGpsData] = useState(false);
  const [isGpsQueryActive, setIsGpsQueryActive] = useState(false);
  const [activeDataSource, setActiveDataSource] = useState<'file' | 'database' | null>(null);
  const [dataTimeRange, setDataTimeRange] = useState<{start: Date, end: Date} | null>(null);
  const [deviceName, setDeviceName] = useState<string | null>(null);
  const [drawnGeofence, setDrawnGeofence] = useState<{
    coordinates: [number, number][];
    layer: Layer;
  } | null>(null);
  const [showGeofenceDialog, setShowGeofenceDialog] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingGeofence, setEditingGeofence] = useState<GeofenceData | null>(null);
  const [showDeleteConfirmDialog, setShowDeleteConfirmDialog] = useState(false);
  const [geofenceToDelete, setGeofenceToDelete] = useState<string | null>(null);
  
  // New state for detailed plot functionality
  const [isDetailedPlot, setIsDetailedPlot] = useState(false);
  
  const { 
    isLoading: isLoadingGeofences, 
    error: geofenceError
  } = useGeofences();

  const {
    locations,
    isLoading: isLoadingLocations,
    error: locationError,
    refetchLocations  
  } = useLocations();

  const {
    isLoading: isLoadingDevices,
    error: deviceError
  } = useDevices();

  const handleRefreshLocations = async () => {
    try {
      await refetchLocations();
      toast({
        title: "Success",
        description: "Geofences refreshed successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to refresh geofences",
        variant: "destructive",
      });
    }
  };
  

  const handleFileUpload = (
    uploadedFilePath: string,
    gpsFilePath: string | null,
    trailers: string[],
    dates: Record<string, string[]>
  ) => {  
    setFilePath(uploadedFilePath);
    setUniqueTrailers(trailers);
    setAvailableDates(dates);
    setGpsEntries([]);
    setSelectedTrailer(null);
    setSelectedStartDate(null); 
    setSelectedEndDate(null);   
    setError(null);
    setActiveDataSource(null);
    setIsGpsQueryActive(false);
    setDataTimeRange(null);
    setDeviceName(null);
    // Reset detailed plot to default when new file is uploaded
    setIsDetailedPlot(false);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  interface GpsPoint {
    latitude: number;
    longitude: number;
    speedInKmh?: number;
    speed?: number;
    _time: string;
    device_id?: string;
    trailer?: string;
  }

  const handleGpsDataLoaded = (data: GPSPointArray) => {
    setGpsEntries([]);
    setActiveDataSource('database');
    setIsGpsQueryActive(true);
    setDeviceName(data.client_id);
    
    const convertedEntries = data.data.map((point: GpsPoint) => ({
      latitude: point.latitude,
      longitude: point.longitude,
      speed: point.speedInKmh,
      Time: point._time,
      device_id: point.device_id || "",
      trailer: point.trailer || "",
    }));
    
    setGpsEntries(convertedEntries);
    
    if (convertedEntries.length > 0) {
      const sortedEntries = [...convertedEntries].sort((a, b) => {
        const timeA = new Date(a.Time || 0).getTime();
        const timeB = new Date(b.Time || 0).getTime();
        return timeA - timeB;
      });
      
      const startTime = new Date(sortedEntries[0].Time);
      const endTime = new Date(sortedEntries[sortedEntries.length - 1].Time);
      
      setDataTimeRange({ start: startTime, end: endTime });
    } else {
      setDataTimeRange(null);
    }
    
    // Show performance warning for large datasets in detailed mode
    if (isDetailedPlot && convertedEntries.length > 1000) {
      toast({
        title: "Performance Notice",
        description: `Loading ${convertedEntries.length} points in detailed mode. Consider disabling detailed plot for better performance.`,
        variant: "default",
      });
    }
    
    toast({
      title: "Success",
      description: `Loaded ${data.data.length} GPS points for ${data.client_id}`,
    });
  };

  const handleGeofenceDraw = (coordinates: [number, number][], layer: Layer | null) => {
    if (layer) {
      setDrawnGeofence({ coordinates, layer });
      setShowGeofenceDialog(false);
    } else {
      setDrawnGeofence(null);
    }
  };
  
  const handleGeofenceCreate = async (coordinates: [number, number][], geofenceData: GeofenceData) => {
    try {
      const formattedName = formatLocationName(
        geofenceData.name,
        geofenceData.city,
        geofenceData.country
      );
      
      let finalLocationCategory = geofenceData.locationCategory;
      if (geofenceData.locationCategory === 'Customer Locations' && selectedTrailer) {
        const customerName = extractCustomerName(selectedTrailer);
        if (customerName) {
          finalLocationCategory = `${customerName} Locations`;
        }
      }
      
      await locationService.upsertLocation(
        formattedName,
        coordinates,
        finalLocationCategory,
        geofenceData.valueCategory,
        geofenceData.risk,
        geofenceData.country
      );
      
      setDrawnGeofence(null);
      setShowGeofenceDialog(false);
      await refetchLocations();
      
      toast({
        title: "Success",
        description: "Geofence saved successfully",
      });
  
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save geofence",
        variant: "destructive",
      });
    }
  };

  const handleGeofenceUpdate = async (oldName: string, coordinates: [number, number][], geofenceData: GeofenceData) => {
    try {
      const formattedName = formatLocationName(
        geofenceData.name,
        geofenceData.city,
        geofenceData.country
      );
  
      let finalLocationCategory = geofenceData.locationCategory;
      if (geofenceData.locationCategory === 'Customer Locations' && selectedTrailer) {
        const customerName = extractCustomerName(selectedTrailer);
        if (customerName) {
          finalLocationCategory = `${customerName} Locations`;
        }
      }
  
      await locationService.upsertLocation(
        formattedName,
        coordinates,
        finalLocationCategory,
        geofenceData.valueCategory,
        geofenceData.risk,
        geofenceData.country
      );
  
      if (oldName !== formattedName) {
        await locationService.deleteLocation(oldName);
      }
  
      setIsEditing(false);
      setEditingGeofence(null);
      setDrawnGeofence(null);
      setShowGeofenceDialog(false);
      await refetchLocations();
  
      toast({
        title: "Success",
        description: "Geofence updated successfully",
      });
  
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update geofence",
        variant: "destructive",
      });
    }
  };

  const handleGeofenceDelete = async () => {
    if (!geofenceToDelete) return;

    try {
      await locationService.deleteLocation(geofenceToDelete);
      setShowDeleteConfirmDialog(false);
      setGeofenceToDelete(null);
      await refetchLocations();

      toast({
        title: "Success",
        description: "Geofence deleted successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete geofence",
        variant: "destructive",
      });
    }
  };

  const confirmDelete = (locationName: string) => {
    setGeofenceToDelete(locationName);
    setShowDeleteConfirmDialog(true);
  };

  const startEditing = (geofence: GeofenceData, coordinates: [number, number][]) => {
    setEditingGeofence(geofence);
    setIsEditing(true);
    
    if (typeof window !== 'undefined' && window.L) {
      const layer = window.L.polygon(coordinates);
      setDrawnGeofence({ coordinates, layer });
    } else {
      setDrawnGeofence(null);
    }
  };

  const resetGeofenceState = () => {
    setEditingGeofence(null);
    setIsEditing(false);
    setDrawnGeofence(null);
    setShowGeofenceDialog(false);
  };

  const handlePlotData = async () => {
    if (!filePath || !selectedTrailer || !selectedStartDate || !selectedEndDate) {
      setError('Please select trailer, start date and end date');
      return;
    }
  
    setIsLoading(true);
    setError(null);
    setActiveDataSource('file');
    setIsGpsQueryActive(false);
    setDataTimeRange(null);
    setDeviceName(null);
  
    try {
      const formattedStartDate = new Date(selectedStartDate)
        .toISOString()
        .split('T')[0];
        
      const formattedEndDate = new Date(selectedEndDate)
        .toISOString()
        .split('T')[0];
      
      console.log("Date Selection:", {
        selectedStartDate,
        selectedEndDate,
        formattedStartDate,
        formattedEndDate,
        isDetailedPlot
      });  
      
      console.log(`Sending request: trailer=${selectedTrailer}, start=${formattedStartDate}, end=${formattedEndDate}, detailed=${isDetailedPlot}`);
  
      const response = await fetch('http://localhost:8000/get_filtered_data/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          file_path: filePath,
          trailer_id: selectedTrailer,
          start_date: formattedStartDate,
          end_date: formattedEndDate,
          date: formattedEndDate, 
          file_type: 'gps' 
        }),
      });
  
      console.log('Response status:', response.status);
      
      const responseText = await response.text();
      console.log('Raw response text length:', responseText.length);
      console.log('Raw response preview:', responseText.substring(0, 200) + '...');
      
      let data: GpsApiResponse = { success: false };
      if (responseText && responseText.trim()) {
        try {
          data = JSON.parse(responseText);
          console.log('Parsed data structure:', {
            success: data.success,
            dataLength: data.data?.length || 0,
            dateRange: data.date_range,
            detailedPlot: isDetailedPlot
          });
          
          if (data.data && Array.isArray(data.data) && data.data.length > 0) {
            const dateCounts: Record<string, number> = {};
            data.data.forEach((entry: GpsEntry) => {
              const date = entry.Time.split('T')[0];
              dateCounts[date] = (dateCounts[date] || 0) + 1;
            });
            console.log('Entries by date:', dateCounts);
          }
        } catch (e) {
          console.error('JSON parse error:', e);
          const errorMessage = e instanceof Error ? e.message : 'Invalid response format';
          throw new Error(`Invalid response format: ${errorMessage}`);
        }
      } else {
        throw new Error('Empty response from server');
      }
  
      if (!response.ok) {
        let message = `Server error: ${response.status}`;
        
        if (data && typeof data === 'object') {
          if (data.detail) message = data.detail;
          else if (data.error) message = data.error;
        }
        
        throw new Error(message);
      }
  
      if (!data || typeof data !== 'object' || data.success !== true) {
        const errorMsg = data && typeof data === 'object' && typeof data.error === 'string' ? 
          data.error : 'Unknown API error';
        throw new Error(errorMsg);
      }
  
      if (!data.data || !Array.isArray(data.data) || data.data.length === 0) {
        throw new Error('No data found for the selected date range');
      }
  
      console.log(`Loaded ${data.data.length} entries`);
      setGpsEntries(data.data);
      
      if (data.data.length > 0) {
        const sortedEntries = [...data.data].sort((a, b) => {
          return new Date(a.Time).getTime() - new Date(b.Time).getTime();
        });
        
        const startTime = new Date(sortedEntries[0].Time);
        const endTime = new Date(sortedEntries[sortedEntries.length - 1].Time);
        
        setDataTimeRange({ start: startTime, end: endTime });
        
        console.log("Data time range:", {
          start: startTime.toISOString(),
          end: endTime.toISOString(),
          uniqueDates: [...new Set(data.data.map((entry: GpsEntry) => entry.Time.split('T')[0]))],
          detailedPlot: isDetailedPlot
        });
      }
      
      // Show performance warning for large datasets in detailed mode
      if (isDetailedPlot && data.data.length > 1000) {
        toast({
          title: "Performance Notice",
          description: `Plotting ${data.data.length} points in detailed mode. Map rendering may be slower.`,
          variant: "default",
        });
      }
      
      toast({
        title: "Success",
        description: `Loaded ${data.data.length} GPS entries${isDetailedPlot ? ' (detailed mode)' : ' (standard mode)'}`,
      });
    } catch (error: unknown) {
      console.error('Error details:', error);
      
      let errorMessage = 'Failed to load data';
      
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (error !== null && error !== undefined) {
        try {
          errorMessage = typeof error === 'object' ? 
            JSON.stringify(error, null, 2) : String(error);
        } catch {
          errorMessage = 'Unspecified error occurred';
        }
      }
      
      console.error('Final error message:', errorMessage);
      setError(errorMessage);
      setGpsEntries([]);
  
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  

  if (geofenceError) {
    toast({
      title: "Error",
      description: "Failed to load geofences",
      variant: "destructive",
    });
  }

  if (locationError) {
    toast({
      title: "Error",
      description: "Failed to load locations",
      variant: "destructive",
    });
  }

  if (deviceError) {
    toast({
      title: "Error",
      description: "Failed to load devices",
      variant: "destructive",
    });
  }

  const isDataLoading = isLoadingGeofences || isLoadingLocations || isLoadingDevices;

  return (
    <div className="flex h-[calc(100vh-120px)] w-full">
      {/* Left Sidebar - Fixed width */}
      <div className="w-64 flex-shrink-0 p-2 overflow-y-auto">
        {/* Data Upload Section */}
        <div className="bg-slate-800/50 rounded-lg p-4 mb-4 border border-slate-700">
          <h2 className="font-semibold flex items-center space-x-2 text-slate-200">
            <Map className="h-4 w-4" />
            <span>Data Management</span>
          </h2>
          
          <DataUploadDialog 
            onUpload={handleFileUpload}
          />
        </div>

        {/* File-based filtering - Updated with detailed plot support */}
        <FilterSection
          uniqueTrailers={uniqueTrailers || []}
          selectedTrailer={selectedTrailer}
          setSelectedTrailer={setSelectedTrailer}
          selectedStartDate={selectedStartDate}
          setSelectedStartDate={setSelectedStartDate}
          selectedEndDate={selectedEndDate}
          setSelectedEndDate={setSelectedEndDate}
          onPlotData={handlePlotData}
          error={error}
          isLoading={isLoading}
          availableDates={availableDates || {}}
          disabled={activeDataSource === 'database'}
          isDetailedPlot={isDetailedPlot}
          setIsDetailedPlot={setIsDetailedPlot}
        />

        {/* Add the new GPS Query Section */}
        <GpsQuerySection 
          onDataLoaded={handleGpsDataLoaded} 
        />

        {(gpsEntries.length > 0 || activeDataSource) && (
          <div className="bg-slate-800/50 rounded-lg p-4 mb-4 border border-slate-700">
            <GpsFilterToggle
              enabled={filterGpsData}
              onToggle={setFilterGpsData}
              disabled={gpsEntries.length === 0}
            />
          </div>
        )}

        {/* Display time range for database queries */}
        {isGpsQueryActive && activeDataSource === 'database' && dataTimeRange && (
          <div className="bg-slate-800/50 rounded-lg p-2 mb-2 border border-slate-700">
            <h2 className="font-semibold flex items-center space-x-2 text-slate-200 mb-2">
              <span></span>
            </h2>
            
            <div className="bg-slate-700/50 border border-slate-600 text-slate-200 px-3 py-2 rounded-md text-sm">
              {deviceName && (
                <div className="mb-1 font-medium">{deviceName}</div>
              )}
              <div className="text-xs flex flex-col gap-1">
                <span><strong>Start:</strong> {formatDate(dataTimeRange.start)}</span>
                <span><strong>End:</strong> {formatDate(dataTimeRange.end)}</span>
                <span className="text-slate-400 mt-1">
                  {gpsEntries.length} data points
                  {isDetailedPlot ? ' (detailed)' : ' (standard)'}
                </span>
              </div>
            </div>
          </div>
        )}

        {gpsEntries.length > 0 && (
          <div className="bg-slate-800/50 rounded-lg p-4 mb-4 border border-slate-700">
            <h2 className="font-semibold flex items-center space-x-2 text-slate-200 mb-3">
              <Download className="h-4 w-4" />
              <span>Export Data</span>
            </h2>
            
          <DownloadRouteAsHTML
            gpsEntries={gpsEntries}
            selectedTrailer={selectedTrailer}
            deviceName={deviceName}
            dataTimeRange={dataTimeRange}
            isGpsQueryActive={isGpsQueryActive}
            filterGpsData={filterGpsData}
            locations={locations} 
          />
          </div>
        )}

        {gpsEntries.length === 0 && !isLoading && activeDataSource === 'database' && (
          <div className="bg-slate-800/50 rounded-lg p-4 mb-4 border border-slate-700">
            <div className="bg-amber-900/50 border border-amber-500 text-amber-200 px-3 py-2 rounded-md text-sm flex items-start">
              <AlertCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
              <div>
                <p><strong>No GPS data available</strong></p>
                <p className="text-xs mt-1">Try adjusting your query parameters</p>
              </div>
            </div>
          </div>
        )}

        {drawnGeofence && (
          <div className="bg-slate-800/50 rounded-lg p-4 mb-4 border border-slate-700">
            <h2 className="font-semibold flex items-center space-x-2 text-slate-200">
              <Map className="h-4 w-4" />
              <span>{isEditing ? 'Edit Geofence' : 'New Geofence'}</span>
            </h2>
            <button
              onClick={() => setShowGeofenceDialog(true)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
            >
              {isEditing ? 'Edit Geofence' : 'Save Geofence'}
            </button>
          </div>
        )}

      </div>

      {isEditing && drawnGeofence && (
        <div className="bg-slate-800/50 rounded-lg p-4 mb-4 border border-slate-700 max-w-xs">
          <h2 className="font-semibold flex items-center space-x-2 text-slate-200">
            <Map className="h-4 w-4" />
            <span>Editing Geofence</span>
          </h2>
          <div className="text-xs text-slate-400 mb-2">
            Use the blue dots to reshape the boundary. Click and drag to move points.
          </div>
          <button
            onClick={() => setShowGeofenceDialog(true)}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded mt-2 text-sm"
          >
            Save Boundary Changes
          </button>
          <button
            onClick={() => {
              resetGeofenceState();
            }}
            className="w-full bg-slate-600 hover:bg-slate-700 text-white px-4 py-2 rounded mt-2 text-sm"
          >
            Cancel Editing
          </button>
        </div>
      )}

      <div className="flex-grow h-full px-2">
        <div className="bg-slate-800/50 rounded-lg p-1 h-full border border-slate-700 overflow-hidden">
          {isDataLoading ? (
            <div className="h-full w-full flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
            </div>
          ) : (
            <LocationMap
              gpsEntries={gpsEntries}
              selectedTrailer={selectedTrailer}
              startDate={selectedStartDate} 
              endDate={selectedEndDate}
              onLocationSelect={() => { /* handle location selection */ }}
              onGeofenceCreate={handleGeofenceCreate}
              onGeofenceUpdate={handleGeofenceUpdate}
              onGeofenceDraw={handleGeofenceDraw}
              showGeofenceDialog={showGeofenceDialog}
              setShowGeofenceDialog={setShowGeofenceDialog}
              drawnGeofence={drawnGeofence}
              setDrawnGeofence={setDrawnGeofence}
              locations={locations}
              onRefreshLocations={handleRefreshLocations}
              isGpsQueryActive={isGpsQueryActive}
              isEditing={isEditing}
              editingGeofence={editingGeofence}
              startEditing={startEditing}
              showDeleteConfirmDialog={showDeleteConfirmDialog}
              setShowDeleteConfirmDialog={setShowDeleteConfirmDialog}
              geofenceToDelete={geofenceToDelete}
              handleDeleteGeofence={handleGeofenceDelete}
              confirmDeleteGeofence={confirmDelete}
              filterGpsData={filterGpsData}
              isDetailedPlot={isDetailedPlot}
            />
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        open={showDeleteConfirmDialog}
        onOpenChange={setShowDeleteConfirmDialog}
        locationName={geofenceToDelete}
        onConfirm={handleGeofenceDelete}
      />
    </div>
  );
}