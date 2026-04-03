import React, { useCallback, useMemo } from 'react';
import DatePicker from "react-datepicker";
import { CalendarIcon, Filter, PlayCircle, Truck } from 'lucide-react';
import { Button } from "@/components/ui/button";
import "react-datepicker/dist/react-datepicker.css";

interface FilterSectionProps {
  uniqueTrailers: string[];
  selectedTrailer: string | null;
  setSelectedTrailer: (trailer: string | null) => void;
  selectedStartDate: Date | null; 
  setSelectedStartDate: (date: Date | null) => void;  
  selectedEndDate: Date | null;  
  setSelectedEndDate: (date: Date | null) => void;  
  onPlotData: () => void;
  error: string | null;
  isLoading: boolean;
  availableDates: Record<string, string[]>;
  disabled?: boolean;
  isDetailedPlot?: boolean;
  setIsDetailedPlot?: (detailed: boolean) => void;
}

const FilterSection: React.FC<FilterSectionProps> = ({
  uniqueTrailers = [],
  selectedTrailer,
  setSelectedTrailer,
  selectedStartDate, 
  setSelectedStartDate, 
  selectedEndDate,  
  setSelectedEndDate,
  onPlotData,
  error,
  isLoading,
  availableDates = {},
  disabled = false,
  isDetailedPlot = false,
  setIsDetailedPlot
}) => {
  const availableDatesForTrailer = useMemo(() => {
    if (!selectedTrailer || !availableDates || !availableDates[selectedTrailer]) return [];
    const convertedDates = availableDates[selectedTrailer].map(dateStr => {
      const [year, month, day] = dateStr.split('-').map(Number);
      return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
    });
    return convertedDates;
  }, [selectedTrailer, availableDates]);

  const handleStartDateChange = (date: Date | null) => {
    if (!date) {
      setSelectedStartDate(null);
      return;
    }

    const utcDate = new Date(Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      0, 0, 0, 0
    ));
    
    setSelectedStartDate(utcDate);
    
    if (!selectedEndDate || selectedEndDate < utcDate) {
      setSelectedEndDate(utcDate);
    }
  };

  const handleEndDateChange = (date: Date | null) => {
    if (!date) {
      setSelectedEndDate(null);
      return;
    }

    const utcDate = new Date(Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      0, 0, 0, 0
    ));
    
    setSelectedEndDate(utcDate);
  };

  const hasDataForDate = useCallback((date: Date): boolean => {
    return availableDatesForTrailer.some(availableDate => {
      const availableDateUtc = new Date(Date.UTC(
        availableDate.getUTCFullYear(),
        availableDate.getUTCMonth(),
        availableDate.getUTCDate()
      ));
      const checkDateUtc = new Date(Date.UTC(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
      ));
      return availableDateUtc.getTime() === checkDateUtc.getTime();
    });
  }, [availableDatesForTrailer]);

  // Get the earliest available date to open the calendar to that month/year
  const earliestAvailableDate = useMemo(() => {
    if (availableDatesForTrailer.length === 0) return null;
    return new Date(Math.min(...availableDatesForTrailer.map(d => d.getTime())));
  }, [availableDatesForTrailer]);

  // Get button text based on loading state
  const getButtonText = () => {
    if (isLoading) return 'Loading...';
    return 'Plot Route';
  };

  return (
    <div className="bg-slate-800/50 rounded-lg p-4 space-y-4 border border-slate-700">
      <h2 className="font-semibold flex items-center space-x-2 text-slate-200">
        <Filter className="h-4 w-4" />
        <span>Filters</span>
      </h2>

      {/* Data Selection */}
      <div className="space-y-2">
        <label className="text-sm text-slate-400 flex items-center gap-2">
          <Truck className="h-4 w-4" />
          Data
        </label>
        <select 
          className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-slate-200 text-sm"
          value={selectedTrailer || ''}
          onChange={(e) => {
            const newTrailer = e.target.value || null;
            setSelectedTrailer(newTrailer);
            setSelectedStartDate(null);
            setSelectedEndDate(null);
          }}
          disabled={uniqueTrailers.length === 0}
        >
          <option value="">Select Data</option>
          {uniqueTrailers.map((trailer) => (
            <option key={trailer} value={trailer}>
              {trailer}
            </option>
          ))}
        </select>
      </div>

      {/* Start Date Selection with Highlighted Available Dates */}
      <div className="space-y-2">
        <label className="text-sm text-slate-400 flex items-center gap-2">
          <CalendarIcon className="h-4 w-4" />
          Start Date
        </label>
        <div className="relative">
          <style>
            {`
              .react-datepicker {
                font-family: inherit !important;
                background-color: rgb(30 41 59) !important;
                border: 1px solid rgb(51 65 85) !important;
              }
              .react-datepicker__header {
                background-color: rgb(30 41 59) !important;
                border-bottom: 1px solid rgb(51 65 85) !important;
                padding: 10px;
              }
              .react-datepicker__current-month {
                color: white !important;
                font-weight: 600 !important;
              }
              .react-datepicker__day-name {
                color: rgb(148 163 184) !important;
              }
              .react-datepicker__day {
                color: rgb(148 163 184) !important;
              }
              .react-datepicker__day--selected {
                background-color: rgb(37 99 235) !important;
                color: white !important;
                font-weight: bold !important;
              }
              .react-datepicker__day--has-data {
                background-color: rgb(51 65 85) !important;
                color: white !important;
                font-weight: 500 !important;
                position: relative;
              }
              .react-datepicker__day--has-data::after {
                content: '';
                position: absolute;
                bottom: 2px;
                left: 50%;
                transform: translateX(-50%);
                width: 4px;
                height: 4px;
                background-color: rgb(37 99 235);
                border-radius: 50%;
              }
              .react-datepicker__day--disabled {
                color: rgb(71 85 105) !important;
                cursor: not-allowed;
              }
              .react-datepicker__day:hover:not(.react-datepicker__day--disabled):not(.react-datepicker__day--selected) {
                background-color: rgb(71 85 105) !important;
              }
            `}
          </style>
          <DatePicker
            selected={selectedStartDate}
            onChange={handleStartDateChange}
            openToDate={earliestAvailableDate || undefined}
            dateFormat="dd/MM/yyyy"
            className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-slate-200 text-sm"
            placeholderText="Select start date"
            wrapperClassName="w-full"
            popperClassName="z-50"
            dayClassName={date => 
              hasDataForDate(date) ? "react-datepicker__day--has-data" : ""
            }
            filterDate={hasDataForDate}
            disabled={!selectedTrailer}
            showPopperArrow={false}
          />
        </div>
      </div>

      {/* End Date Selection */}
      <div className="space-y-2">
        <label className="text-sm text-slate-400 flex items-center gap-2">
          <CalendarIcon className="h-4 w-4" />
          End Date
        </label>
        <div className="relative">
          <DatePicker
            selected={selectedEndDate}
            onChange={handleEndDateChange}
            openToDate={earliestAvailableDate || undefined}
            dateFormat="dd/MM/yyyy"
            className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-slate-200 text-sm"
            placeholderText="Select end date"
            wrapperClassName="w-full"
            popperClassName="z-50"
            dayClassName={date => 
              hasDataForDate(date) ? "react-datepicker__day--has-data" : ""
            }
            filterDate={date => {
              return hasDataForDate(date) && (!selectedStartDate || date >= selectedStartDate);
            }}
            disabled={!selectedTrailer || !selectedStartDate}
            showPopperArrow={false}
            minDate={selectedStartDate || undefined} 
          />
        </div>
      </div>

      {/* Detailed Plot Toggle */}
      {setIsDetailedPlot && (
        <div className="space-y-2">
          <label className="text-sm text-slate-400">
            Detailed Plot
          </label>
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => setIsDetailedPlot(!isDetailedPlot)}
              className={`
                relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                ${isDetailedPlot 
                  ? 'bg-blue-600 hover:bg-blue-700' 
                  : 'bg-slate-600 hover:bg-slate-500'
                }
              `}
              disabled={disabled}
            >
              <span
                className={`
                  inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                  ${isDetailedPlot ? 'translate-x-6' : 'translate-x-1'}
                `}
              />
            </button>
            <span className="text-sm text-slate-300">
              Detailed Plot
            </span>
          </div>
          <div className="text-xs text-slate-500">
            {isDetailedPlot 
              ? 'Shows all GPS points (may impact performance with large datasets)'
              : ''
            }
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="bg-red-900/50 border border-red-500 text-red-200 px-3 py-2 rounded-md text-sm">
          {error}
        </div>
      )}

      {/* Plot Button */}
      <Button
        onClick={onPlotData}
        disabled={!selectedTrailer || !selectedStartDate || !selectedEndDate || isLoading || disabled}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-2"
      >
        <PlayCircle className="h-4 w-4" />
        {getButtonText()}
      </Button>

    </div>
  );
};

export default FilterSection;