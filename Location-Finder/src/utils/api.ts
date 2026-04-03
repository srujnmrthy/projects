// src/utils/api.ts
export function getApiUrl(endpoint: string): string {
  if (typeof window !== 'undefined' && window.electron && window.electronServerPort) {
    return `http://localhost:${window.electronServerPort}${endpoint}`;
  }
  return `http://localhost:8000${endpoint}`;
}

export async function apiFetch(endpoint: string, options?: RequestInit): Promise<Response> {
  const url = getApiUrl(endpoint);
  return fetch(url, options);
}

// Instead of declaring global types here, let's extend the existing ones
// The types are defined in your local types modules (e.g., types/gps.ts, types/plot.ts)