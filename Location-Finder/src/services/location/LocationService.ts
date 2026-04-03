import { LocationUpdateData } from 'types/gps';

const VALID_VALUE_CATEGORIES = ['Productive', 'Unproductive', 'Bode', null] as const;
type ValueCategory = typeof VALID_VALUE_CATEGORIES[number];

class LocationService {
  private validateCoordinates(coordinates: [number, number][]): void {
    if (!Array.isArray(coordinates) || coordinates.length === 0) {
      throw new Error('Coordinates must be a non-empty array');
    }

    coordinates.forEach((coord, index) => {
      if (!Array.isArray(coord) || coord.length !== 2) {
        throw new Error(`Invalid coordinate at index ${index}: must be [lat, lng]`);
      }
      const [lat, lng] = coord;
      if (typeof lat !== 'number' || typeof lng !== 'number') {
        throw new Error(`Invalid coordinate at index ${index}: must be numbers`);
      }
      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        throw new Error(`Invalid coordinate at index ${index}: out of bounds`);
      }
    });
  }

  private validateValueCategory(category: string | null): asserts category is ValueCategory {
    if (category !== null && !VALID_VALUE_CATEGORIES.includes(category as ValueCategory)) {
      throw new Error(`Invalid value category: ${category}. Must be one of: ${VALID_VALUE_CATEGORIES.join(', ')}`);
    }
  }



  private extractCountry(place: string): string {
    if (typeof place !== 'string' || place.trim() === '') return 'UNKNOWN';

    const parts = place.split('_').map(p => p.trim()).filter(Boolean);
    if (parts.length === 0) return 'UNKNOWN';

    const countryCode = parts[parts.length - 1].toUpperCase();
    return countryCode || 'UNKNOWN';
  }

  private getRfaWeight(locationCategory: string | null): number | null {
    return configService.getRfaWeight(locationCategory);
  }

  private prepareLocationData(
    location: string,
    coordinates: [number, number][],
    locationCategory: string | null,
    valueCategory: string | null,
    isRiskLocation: boolean,
    countryInput?: string
  ): LocationUpdateData {
    console.log('Preparing location data:', {
      location,
      coordinates,
      locationCategory,
      valueCategory,
      isRiskLocation,
      countryInput
    });
  
    const country = countryInput && countryInput.trim() !== ''
      ? countryInput
      : this.extractCountry(location);
  
    const preparedData = {
      location: location,
      coordinates: coordinates,
      location_type: locationCategory,
      country: country,
    };
  
    console.log('Final prepared data:', preparedData);
    return preparedData;
  }

  async deleteLocation(location: string): Promise<void> {
    try {
      console.log('🗑️ Deleting location via API:', location);
      
      const response = await fetch(`/api/locations/${encodeURIComponent(location)}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Error deleting location:', errorData);
        throw new Error(errorData.error || 'Failed to delete location');
      }

      console.log('✅ Location deleted successfully:', location);
    } catch (err) {
      console.error('❌ Error in deleteLocation:', err);
      throw err;
    }
  }

  async upsertLocation(
    location: string,
    coordinates: [number, number][],
    locationCategory: string,
    valueCategory: string | null,
    isRiskLocation: boolean,
    country: string
  ): Promise<void> {
    try {
      console.log('📝 Starting location upsert with category:', locationCategory);
      
      const locationData = this.prepareLocationData(
        location,
        coordinates,
        locationCategory,
        valueCategory,
        isRiskLocation,
        country
      );

      console.log('📤 Upserting to locations via API with data:', locationData);

      const response = await fetch('/api/locations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: locationData.location,
          coordinates: locationData.coordinates,
          locationCategory: locationData.location_type,
          country: locationData.country,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('❌ API upsert error:', errorData);
        throw new Error(errorData.error || 'Failed to upsert location');
      }

      const result = await response.json();
      console.log('✅ Location upserted successfully:', result);

    } catch (err) {
      console.error('❌ Error upserting location:', err);
      throw err;
    }
  }


}

export const locationService = new LocationService();