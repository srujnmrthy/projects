import { GpsEntry } from 'types/gps';

export interface PointFilterOptions {
  totalPoints: number;
  isDetailedPlot: boolean;
}

/**
 * Determines the interval for displaying GPS points based on total count and detail level
 * @param options - Configuration for point filtering
 * @returns The interval at which to show points (1 = show all, 2 = show every 2nd, etc.)
 */
export const calculatePointInterval = ({ totalPoints, isDetailedPlot }: PointFilterOptions): number => {
  // If detailed plot is enabled, show all points regardless of count
  if (isDetailedPlot) {
    return 1;
  }

  // For non-detailed plots, show every 2nd point
  return 3;
};

/**
 * Filters GPS entries based on the calculated interval
 * @param entries - Array of GPS entries to filter
 * @param options - Configuration for point filtering
 * @returns Filtered array of GPS entries with their original indices
 */
export const filterGpsPointsForDisplay = (
  entries: GpsEntry[], 
  options: PointFilterOptions
): Array<{ entry: GpsEntry; originalIndex: number }> => {
  const interval = calculatePointInterval(options);
  
  return entries
    .map((entry, index) => ({ entry, originalIndex: index }))
    .filter(({ originalIndex }) => {
      // Always show first and last points
      if (originalIndex === 0 || originalIndex === entries.length - 1) {
        return false; // These are handled separately as start/end markers
      }
      
      // Show points based on interval
      return originalIndex % interval === 0;
    });
};

/**
 * Alternative filtering approach that provides more granular control based on total points
 * This can be used instead of the simple every-2nd-point approach if needed
 */
export const calculateAdaptivePointInterval = ({ totalPoints, isDetailedPlot }: PointFilterOptions): number => {
  if (isDetailedPlot) {
    return 1; // Show all points
  }

  // Adaptive intervals based on total points for non-detailed view
  if (totalPoints > 2000) return 4;
  if (totalPoints > 1000) return 3;
  if (totalPoints > 500) return 2;
  return 1; // Show all points for smaller datasets
};

/**
 * Get a descriptive text for the current filtering level
 */
export const getFilterDescription = ({ totalPoints, isDetailedPlot }: PointFilterOptions): string => {
  if (isDetailedPlot) {
    return `Showing all ${totalPoints} points`;
  }
  
  const interval = calculatePointInterval({ totalPoints, isDetailedPlot });
  const estimatedPoints = Math.floor(totalPoints / interval);
  return ``;
};