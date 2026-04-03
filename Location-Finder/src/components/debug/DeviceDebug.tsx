// components/debug/DeviceDebug.tsx
import React from 'react';
import { useDevices } from '@/hooks/useDevices';

// This is a debugging component that you can add temporarily to your application
// It will help you see the device data that's being fetched from Supabase
const DeviceDebug: React.FC = () => {
  const { devices, isLoading, error, refetchDevices } = useDevices();

  return (
    <div className="p-4 bg-red-800/30 border border-red-500 rounded-lg text-white text-sm mt-4">
      <h3 className="font-bold mb-2">Device Debug Panel</h3>
      
      <div className="mb-2">
        <button 
          onClick={() => refetchDevices()} 
          className="bg-blue-600 text-white px-3 py-1 rounded text-xs"
        >
          Reload Devices
        </button>
      </div>
      
      <div className="mb-2">
        <strong>Status:</strong> {isLoading ? 'Loading...' : 'Ready'}
      </div>
      
      {error && (
        <div className="mb-2 text-red-300">
          <strong>Error:</strong> {error}
        </div>
      )}
      
      <div className="mb-2">
        <strong>Device Count:</strong> {devices.length}
      </div>
      
      {devices.length > 0 && (
        <div className="mt-2">
          <strong>Devices:</strong>
          <div className="max-h-40 overflow-y-auto mt-1 bg-black/30 p-2 rounded">
            {devices.map((device, index) => (
              <div key={index} className="mb-1 pb-1 border-b border-red-800/30 last:border-0">
                <div><strong>ID:</strong> {device.device_id}</div>
                <div><strong>Name:</strong> {device.device_name || 'Unnamed'}</div>
                <div><strong>Trailer:</strong> {device.trailer || 'Unknown'}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DeviceDebug;