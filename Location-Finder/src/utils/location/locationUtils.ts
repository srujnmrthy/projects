export const formatLocationName = (name: string, city: string, country: string): string => {
  const cleanName = name.trim();
  const cleanCity = city.trim();
  let cleanCountryCode = country.trim().toUpperCase();

  if (!cleanCountryCode) {
    cleanCountryCode = 'UNKNOWN';
  }

  if (cleanCity) {
    return `${cleanName}_${cleanCity}_${cleanCountryCode}`;
  } else {
    return `${cleanName}_${cleanCountryCode}`;
  }
};

export const extractCustomerName = (trailerName: string): string | null => {
  if (!trailerName) return null;
  const parts = trailerName.split('_');
  return parts[0] || null;
};