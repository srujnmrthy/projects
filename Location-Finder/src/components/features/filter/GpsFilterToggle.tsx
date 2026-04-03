import React from 'react';

interface GpsFilterToggleProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  disabled?: boolean;
}

const GpsFilterToggle: React.FC<GpsFilterToggleProps> = ({ 
  enabled, 
  onToggle,
  disabled = false
}) => {
  return (
    <div className="flex items-center justify-between mb-4 mt-2">
      <div className="flex items-center space-x-2">
        <label 
          htmlFor="filter-gps" 
          className="text-sm font-medium text-slate-200 cursor-pointer flex items-center"
        >
          Filter GPS Anomalies
          <span className="ml-1.5 text-slate-400 text-xs">(removes unrealistic data points)</span>
        </label>
      </div>
      <input
        id="filter-gps"
        type="checkbox"
        checked={enabled}
        onChange={(e) => onToggle(e.target.checked)}
        disabled={disabled}
        className="h-4 w-4"
      />
    </div>
  );
};

export default GpsFilterToggle;