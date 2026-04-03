import { GPSPointArray } from 'types/gps';
import { toast } from '@/components/ui/use-toast';

export const fetchGpsData = async (
    selectedDeviceName: string,
    selectedStartTime: Date | undefined,
    selectedEndTime: Date | undefined,
    setIsGpsDataLoading: (isLoading: boolean) => void,
    setGpsData: (data: GPSPointArray | null) => void,
) => {
    setIsGpsDataLoading(true);
    setGpsData(null);

    try {
        if (!selectedDeviceName || !selectedStartTime || !selectedEndTime) {
            throw new Error('Device name, start time, and end time are required');
        }

        const response = await fetch('/api/gps-data', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                client_id: selectedDeviceName,
                start_time: selectedStartTime?.toISOString(),
                end_time: selectedEndTime?.toISOString(),
            }),
        });

        if (!response.ok) {
            if (response.status === 404) {
                toast({
                    title: "No Data Found",
                    description: `No GPS data found for ${selectedDeviceName} in the selected time range`,
                    variant: "destructive",
                });
                return;
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const rawData = await response.json() as GPSPointArray;

        if (!rawData.data || rawData.data.length === 0) {
            toast({
                title: "No Data Found",
                description: `No GPS data found for ${selectedDeviceName} in the selected time range`,
                variant: "destructive",
            });
            return;
        }

        toast({
            title: "Data Loaded",
            description: `Found ${rawData.data.length} GPS points for ${selectedDeviceName}`,
        });

        setGpsData({ client_id: rawData.client_id, data: rawData.data });
    } catch (error) {
        console.error('Error fetching GPS data:', error);
        toast({
            title: "Error",
            description: error instanceof Error ? error.message : "An error occurred while fetching GPS data",
            variant: "destructive",
        });
    } finally {
        setIsGpsDataLoading(false);
    }
};