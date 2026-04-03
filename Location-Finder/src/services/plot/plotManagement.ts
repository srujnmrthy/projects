import { ApiClient } from '../api/apiClient';
import type { FilterRequest } from 'types/plot';

export class PlotManagementService {
  private api = ApiClient.getInstance();

  async getFilteredData(request: FilterRequest, window: number = 0) {
    const queryParams = new URLSearchParams();
    queryParams.append('window', window.toString());

    const response = await this.api.post('/get_filtered_data/', request);
    return response;
  }
}