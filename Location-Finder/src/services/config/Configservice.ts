import locationCategories from '@/app/config/location-categories.json';
import rfaWeights from '@/app/config/rfa-weights.json';
import valueCategories from '@/app/config/value-categories.json';


export interface Country {
  code: string;
  name: string;
}

class ConfigService {
  private static instance: ConfigService;
  
  private constructor() {}
  
  static getInstance(): ConfigService {
    if (!ConfigService.instance) {
      ConfigService.instance = new ConfigService();
    }
    return ConfigService.instance;
  }

  getLocationCategories(): string[] {
    return locationCategories.categories;
  }

  getRfaWeights(): Record<string, number> {
    return rfaWeights.weights;
  }

  getValueCategories(): string[] {
    return valueCategories.categories;
  }

  getRfaWeight(locationCategory: string | null): number | null {
    if (!locationCategory) return null;
    
    const trimmedCategory = locationCategory.trim();
    const weights = this.getRfaWeights();
    
    if (trimmedCategory.endsWith('Locations')) {
      const standardLocationsCategories = [
        'Other Logistics',
        'Unknown Locations'
      ];
      
      if (!standardLocationsCategories.includes(trimmedCategory)) {
        return weights['Customer Locations'];
      }
    }
    
    const weight = weights[trimmedCategory];
    if (weight !== undefined) return weight;
    
    const matchingKey = Object.keys(weights).find(
      key => key.toLowerCase() === trimmedCategory.toLowerCase()
    );
    
    return matchingKey ? weights[matchingKey] : null;
  }
}

export const configService = ConfigService.getInstance();