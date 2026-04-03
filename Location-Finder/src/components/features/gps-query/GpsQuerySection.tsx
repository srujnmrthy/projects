import React, { useState, useEffect } from 'react';
import DatePicker from "react-datepicker";
import { Calendar, Database, Clock, Truck, Search, AlertTriangle } from 'lucide-react';
import { Button } from "@/components/ui/button";
import "react-datepicker/dist/react-datepicker.css";
import { toast } from '@/components/ui/use-toast';
import { GPSPointArray } from 'types/gps';
import { useDevices } from '@/hooks/useDevices';
import { useGpsData } from '@/hooks/useGpsData';

const calendarStyles = `
  .react-datepicker-wrapper {
    width: 100%;
  }
  
  .react-datepicker-popper {
    z-index: 40 !important;
  }
  
  .react-datepicker {
    font-family: inherit;
    background-color: rgb(15, 23, 42) !important;
    border: 1px solid rgb(51, 65, 85) !important;
    border-radius: 0.375rem;
    color: rgb(203, 213, 225) !important;
  }
  
  .react-datepicker__header {
    background-color: rgb(30, 41, 59) !important;
    border-bottom: 1px solid rgb(51, 65, 85) !important;
  }
  
  .react-datepicker__current-month,
  .react-datepicker__day-name,
  .react-datepicker-time__header {
    color: rgb(203, 213, 225) !important;
  }
  
  .react-datepicker__day {
    color: rgb(203, 213, 225) !important;
  }
  
  .react-datepicker__day:hover {
    background-color: rgb(51, 65, 85) !important;
  }
  
  .react-datepicker__day--selected,
  .react-datepicker__day--keyboard-selected {
    background-color: rgb(59, 130, 246) !important;
    color: white !important;
  }
  
  .react-datepicker__day--disabled {
    color: rgb(100, 116, 139) !important;
  }
  
  .react-datepicker__time-container {
    border-left-color: rgb(51, 65, 85) !important;
  }
  
  .react-datepicker__time-list {
    background-color: rgb(15, 23, 42) !important;
    scrollbar-width: thin;
    scrollbar-color: rgb(51, 65, 85) rgb(15, 23, 42);
  }
  
  .react-datepicker__time-list::-webkit-scrollbar {
    width: 6px;
  }
  
  .react-datepicker__time-list::-webkit-scrollbar-track {
    background: rgb(15, 23, 42);
  }
  
  .react-datepicker__time-list::-webkit-scrollbar-thumb {
    background: rgb(51, 65, 85);
    border-radius: 3px;
  }
  
  .react-datepicker__time-list-item {
    color: rgb(203, 213, 225) !important;
    padding: 5px 10px !important;
  }
  
  .react-datepicker__time-list-item:hover {
    background-color: rgb(51, 65, 85) !important;
  }
  
  .react-datepicker__time-list-item--selected {
    background-color: rgb(59, 130, 246) !important;
    font-weight: bold;
  }
`;

interface GpsQuerySectionProps {
  onDataLoaded: (gpsData: GPSPointArray) => void;
}

const GpsQuerySection: React.FC<GpsQuerySectionProps> = ({ onDataLoaded }) => {
  const { devices, isLoading: isLoadingDevices, error: deviceError } = useDevices();
  const { isLoading: isLoadingGpsData, error: gpsError, queryGpsDataByDeviceName } = useGpsData();
  
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<Date | null>(new Date(Date.now() - 24 * 60 * 60 * 1000)); // Default to 24 hours ago
  const [endDate, setEndDate] = useState<Date | null>(new Date()); // Default to now
  const [error, setError] = useState<string | null>(null);
  const [noDataFound, setNoDataFound] = useState<boolean>(false);
  const [lastQueryInfo, setLastQueryInfo] = useState<{deviceName: string, startDate: Date, endDate: Date} | null>(null);
  
  useEffect(() => {
    if (!document.getElementById('datepicker-styles')) {
      const styleElement = document.createElement('style');
      styleElement.id = 'datepicker-styles';
      styleElement.innerHTML = calendarStyles;
      document.head.appendChild(styleElement);
    }
    
    return () => {
      const styleElement = document.getElementById('datepicker-styles');
      if (styleElement) {
        document.head.removeChild(styleElement);
      }
    };
  }, []);
  
  useEffect(() => {
    if (deviceError) {
      setError(deviceError);
      toast({
        title: "Error",
        description: "Failed to load devices from database",
        variant: "destructive",
      });
    }
  }, [deviceError]);
  
  useEffect(() => {
    if (gpsError) {
      setError(gpsError);
    }
  }, [gpsError]);

  useEffect(() => {
    console.log('Devices list updated:', devices);
    
    if (selectedDevice) {
      const deviceStillExists = devices.some(
        device => String(device.device_id) === String(selectedDevice)
      );
      
      console.log('Selected device still exists in list:', deviceStillExists);
      
      if (!deviceStillExists && devices.length > 0) {
        console.warn('Selected device no longer in list, resetting selection');
        setSelectedDevice(null);
      }
    }
  }, [devices, selectedDevice]);
  
  const handleQueryGpsData = async () => {
    if (!selectedDevice) {
      setError('Please select a device');
      return;
    }

    if (!startDate || !endDate) {
      setError('Please select both start and end dates');
      return;
    }

    setNoDataFound(false);
    setError(null);

    try {
      console.log('Current selected device ID:', selectedDevice);
      console.log('Available devices:', devices);
      
      let selectedDeviceData = devices.find(
        device => String(device.device_id) === String(selectedDevice)
      );

      console.log('Found device data:', selectedDeviceData);
      
      if (!selectedDeviceData) {
        console.log('Device not found by direct comparison, trying alternatives...');
        
        selectedDeviceData = devices.find(
          device => String(device.device_id).trim() === String(selectedDevice).trim()
        );
        
        if (!selectedDeviceData) {
          selectedDeviceData = devices.find(device => 
            String(device.device_id) === String(selectedDevice) || 
            String(device.device_name) === String(selectedDevice) ||
            device.device_id.toString() === selectedDevice
          );
        }
        
        if (!selectedDeviceData && devices.length > 0) {
          console.log('Falling back to first device in list');
          selectedDeviceData = devices[0]; 
        }
        
        if (!selectedDeviceData) {
          throw new Error(`Could not find device with ID ${selectedDevice}. Available devices: ${devices.length}`);
        }
      }
      
      console.log('Using device for query:', selectedDeviceData);
      
      const deviceName = selectedDeviceData.device_name;
      
      setLastQueryInfo({
        deviceName,
        startDate: new Date(startDate),
        endDate: new Date(endDate)
      });
      
      const gpsData = await queryGpsDataByDeviceName(deviceName, startDate, endDate);
      
      if (!gpsData) {
        return;
      }
      
      const enhancedData: GPSPointArray = {
        ...gpsData,
        client_id: selectedDeviceData.device_name,
        trailer: selectedDeviceData.trailer
      };

      if (!gpsData.data || gpsData.data.length === 0) {
        setNoDataFound(true);
        toast({
          title: "No Data",
          description: `No GPS data found for ${selectedDeviceData.device_name} in the selected time range`,
          variant: "default",
        });
      } else {
        setNoDataFound(false);
        
        onDataLoaded(enhancedData);
        
        toast({
          title: "Success",
          description: `Loaded ${gpsData.data.length} GPS points for ${selectedDeviceData.device_name}`,
        });
      }
    } catch (err) {
      console.error('Error handling GPS data query:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to query GPS data';
      setError(errorMessage);
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  // Format dates for display
  const formatDate = (date: Date) => {
    return date.toLocaleString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const sortedDevices = [...devices].sort((a, b) => {
    const nameA = (a.device_name || a.device_id).toLowerCase();
    const nameB = (b.device_name || b.device_id).toLowerCase();
    return nameA.localeCompare(nameB);
  });

  interface CustomInputProps {
    value?: string;
    onClick?: () => void;
    onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
    placeholder?: string;
  }

  const CustomDateInput = React.forwardRef<HTMLInputElement, CustomInputProps>((props, ref) => {
    return (
      <input
        {...props}
        ref={ref}
        className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-slate-200 text-sm"
      />
    );
  });
  CustomDateInput.displayName = "CustomDateInput";

  // Generate hour and minute options
  const hourOptions = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
  const minuteOptions = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));

  // Helper function to set time on a date
  const setTimeOnDate = (date: Date, hours: number, minutes: number) => {
    const newDate = new Date(date);
    newDate.setHours(hours, minutes, 0, 0);
    return newDate;
  };

  // Helper functions to get hour and minute from date
  const getHourFromDate = (date: Date) => date.getHours().toString().padStart(2, '0');
  const getMinuteFromDate = (date: Date) => date.getMinutes().toString().padStart(2, '0');

  return (
    <div className="bg-slate-800/50 rounded-lg p-4 space-y-4 border border-slate-700">
      <h2 className="font-semibold flex items-center space-x-2 text-slate-200">
        <Database className="h-4 w-4" />
        <span>GPS Data Query</span>
      </h2>

      {/* Device Selection */}
      <div className="space-y-2">
        <label className="text-sm text-slate-400 flex items-center gap-2">
          <Truck className="h-4 w-4" />
          Device
        </label>
        <select 
          className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-slate-200 text-sm"
          value={selectedDevice || ''}
          onChange={(e) => {
            const newValue = e.target.value;
            console.log('Selected new device:', newValue);
            setSelectedDevice(newValue);
            
            const selectedDevice = devices.find(d => String(d.device_id) === String(newValue));
            console.log('Matched device:', selectedDevice);
          }}
          disabled={isLoadingDevices}
        >
          <option value="">Select Device</option>
          {sortedDevices.map((device, index) => (
            <option 
              key={`device-${index}`} 
              value={String(device.device_id)}
            >
              {device.device_name || device.device_id} {device.trailer ? `(${device.trailer})` : ''} 
            </option>
          ))}
        </select>
        {isLoadingDevices && (
          <div className="text-sm text-slate-400">Loading devices...</div>
        )}
      </div>

      {/* Date and Time Selection */}
      <div className="grid grid-cols-1 gap-4">
        {/* Start Date and Time */}
        <div className="space-y-2">
          <label className="text-sm text-slate-400 flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Start Date & Time
          </label>
          <div className="space-y-2">
            {/* Start Date */}
            <div>
              <DatePicker
                selected={startDate}
                onChange={(date) => {
                  if (date && startDate) {
                    // Preserve the time when changing date
                    const newDate = new Date(date);
                    newDate.setHours(startDate.getHours(), startDate.getMinutes(), 0, 0);
                    setStartDate(newDate);
                  } else {
                    setStartDate(date);
                  }
                }}
                dateFormat="dd/MM/yyyy"
                placeholderText="Select date"
                maxDate={endDate || undefined}
                customInput={<CustomDateInput />}
                withPortal 
              />
            </div>
            {/* Start Time */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <select
                  className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-slate-200 text-sm"
                  value={startDate ? getHourFromDate(startDate) : '00'}
                  onChange={(e) => {
                    if (startDate) {
                      const hours = parseInt(e.target.value);
                      const minutes = startDate.getMinutes();
                      const newDate = setTimeOnDate(startDate, hours, minutes);
                      setStartDate(newDate);
                    }
                  }}
                >
                  {hourOptions.map((hour) => (
                    <option key={hour} value={hour}>
                      {hour}
                    </option>
                  ))}
                </select>
                <div className="text-xs text-slate-500 text-center mt-1">Hour</div>
              </div>
              <div>
                <select
                  className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-slate-200 text-sm"
                  value={startDate ? getMinuteFromDate(startDate) : '00'}
                  onChange={(e) => {
                    if (startDate) {
                      const hours = startDate.getHours();
                      const minutes = parseInt(e.target.value);
                      const newDate = setTimeOnDate(startDate, hours, minutes);
                      setStartDate(newDate);
                    }
                  }}
                >
                  {minuteOptions.map((minute) => (
                    <option key={minute} value={minute}>
                      {minute}
                    </option>
                  ))}
                </select>
                <div className="text-xs text-slate-500 text-center mt-1">Min</div>
              </div>
            </div>
          </div>
        </div>

        {/* End Date and Time */}
        <div className="space-y-2">
          <label className="text-sm text-slate-400 flex items-center gap-2">
            <Clock className="h-4 w-4" />
            End Date & Time
          </label>
          <div className="space-y-2">
            {/* End Date */}
            <div>
              <DatePicker
                selected={endDate}
                onChange={(date) => {
                  if (date && endDate) {
                    // Preserve the time when changing date
                    const newDate = new Date(date);
                    newDate.setHours(endDate.getHours(), endDate.getMinutes(), 0, 0);
                    setEndDate(newDate);
                  } else {
                    setEndDate(date);
                  }
                }}
                dateFormat="dd/MM/yyyy"
                placeholderText="Select date"
                minDate={startDate || undefined}
                customInput={<CustomDateInput />}
                withPortal 
              />
            </div>
            {/* End Time */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <select
                  className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-slate-200 text-sm"
                  value={endDate ? getHourFromDate(endDate) : '23'}
                  onChange={(e) => {
                    if (endDate) {
                      const hours = parseInt(e.target.value);
                      const minutes = endDate.getMinutes();
                      const newDate = setTimeOnDate(endDate, hours, minutes);
                      setEndDate(newDate);
                    }
                  }}
                >
                  {hourOptions.map((hour) => (
                    <option key={hour} value={hour}>
                      {hour}
                    </option>
                  ))}
                </select>
                <div className="text-xs text-slate-500 text-center mt-1">Hour</div>
              </div>
              <div>
                <select
                  className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-slate-200 text-sm"
                  value={endDate ? getMinuteFromDate(endDate) : '59'}
                  onChange={(e) => {
                    if (endDate) {
                      const hours = endDate.getHours();
                      const minutes = parseInt(e.target.value);
                      const newDate = setTimeOnDate(endDate, hours, minutes);
                      setEndDate(newDate);
                    }
                  }}
                >
                  {minuteOptions.map((minute) => (
                    <option key={minute} value={minute}>
                      {minute}
                    </option>
                  ))}
                </select>
                <div className="text-xs text-slate-500 text-center mt-1">Min</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* No Data Message */}
      {noDataFound && lastQueryInfo && (
        <div className="bg-amber-900/50 border border-amber-500 text-amber-200 px-3 py-2 rounded-md text-sm flex items-start">
          <AlertTriangle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
          <div>
            <p><strong>No GPS data found</strong> for device: {lastQueryInfo.deviceName}</p>
            <p className="text-xs mt-1">Time range: {formatDate(lastQueryInfo.startDate)} to {formatDate(lastQueryInfo.endDate)}</p>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="bg-red-900/50 border border-red-500 text-red-200 px-3 py-2 rounded-md text-sm">
          {error}
        </div>
      )}

      {/* Query Button */}
      <Button
        onClick={handleQueryGpsData}
        disabled={isLoadingGpsData || isLoadingDevices || !selectedDevice || !startDate || !endDate}
        className="w-full bg-blue-600 hover:bg-blue-700"
      >
        {isLoadingGpsData ? (
          <>
            <div className="animate-spin mr-2 h-4 w-4 border-2 border-b-transparent border-white rounded-full"></div>
            Loading...
          </>
        ) : (
          <>
            <Search className="mr-2 h-4 w-4" />
            Query GPS Data
          </>
        )}
      </Button>
    </div>
  );
};

export default GpsQuerySection;