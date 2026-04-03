import { Layout } from 'plotly.js';

export interface PlotData {
  data: Array<{
    x: any[];
    y: any[];
    name: string;
    line?: {
      color: string;
      width: number;
    };
    marker?: {
      color: string;
      size: number;
      symbol: string;
      line?: {
        color: string;
        width: number;
      };
      opacity: number;
    };
    mode: string;
    yaxis?: 'y' | 'y2';
    hovertemplate: string;
    legendgroup?: string;
    showlegend?: boolean;
    hoverinfo?: string;
  }>;
  layout?: Partial<Layout>;
  config?: Record<string, any>; 
}

export interface DatashaderPlotProps {
  plotData: PlotData;
  filePath: string;
  isLabelingMode: boolean;
  selectedPoints: string[]; 
  onSelect: (timestamps: string[]) => void;  
}

export interface FilterRequest {
  file_path: string;
  trailer_id: string;
  date: string;
  file_type: 'gps' | 'accelerometer';
}

export interface FilterResponse {
  success: boolean;
  plot?: PlotData;
  error?: string;
  summary?: {
    total_points: number;
    total_windows: number;
    current_window?: number;
    window_size?: number;
    time_range: {
      start: string;
      end: string;
    };
  };
}

export interface LabelRequest {
  file_path: string;
  timestamps: string[];
  label: string;
}

export interface LabelResponse {
  success: boolean;
  message: string;
  output_path?: string;
  csv_path?: string;
  label_distribution?: Record<string, number>;
  error?: string;
}