import React, { useState } from 'react';
import { Upload } from 'lucide-react';

interface DataUploadDialogProps {
  onUpload: (
    filePath: string,
    gpsFilePath: string | null,
    trailers: string[],
    dates: Record<string, string[]>
  ) => void;
  buttonText?: string;
}

export const DataUploadDialog: React.FC<DataUploadDialogProps> = ({ 
  onUpload, 
  buttonText
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedGPSFile, setSelectedGPSFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>, isGPS = false) => {
    const file = event.target.files?.[0];
    if (file) {
      const fileExtension = file.name.split('.').pop()?.toLowerCase();
      if (fileExtension === 'parquet' || fileExtension === 'csv') {
        if (isGPS) {
          setSelectedGPSFile(file);
        } else {
          setSelectedFile(file);
        }
        setError(null);
      } else {
        setError('Please upload a Parquet or CSV file.');
        if (isGPS) {
          setSelectedGPSFile(null);
        } else {
          setSelectedFile(null);
        }
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
  
    setIsProcessing(true);
    setError(null);
  
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      console.log("Selected GPS file:", selectedGPSFile);
      if (selectedGPSFile) {
        formData.append('gps_file', selectedGPSFile);
      }
      
      // Add file_type to formData
      formData.append('file_type', 'gps');
  
      console.log("Uploading files...");
      const response = await fetch('http://localhost:8000/upload/', {
        method: 'POST',
        body: formData,
      });
  
      if (!response.ok) {
        const errorText = await response.text();
        console.error("Upload error response:", errorText);
        throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
      }
  
      const result = await response.json();
      console.log("Raw upload response:", JSON.stringify(result, null, 2));
  
      if (!result.success) {
        throw new Error(result.error || 'Upload failed');
      }
  
      // Add debugging to see all properties
      const allProperties = Object.keys(result);
      console.log("All response properties:", allProperties);
      
      // Look for GPS file path with more flexibility
      const gpsFilePath = result.gps_file_path || result.gpsFilePath || result.gps_filepath || null;
      console.log("Extracted GPS file path:", gpsFilePath);
  
      console.log("Calling onUpload with:", {
        filePath: result.file_path,
        gpsFilePath: gpsFilePath,
        trailers: result.unique_trailers,
        dates: result.available_dates
      });
  
      onUpload(
        result.file_path,
        gpsFilePath,
        result.unique_trailers,
        result.available_dates
      );
      
      setIsOpen(false);
      setSelectedFile(null);
      setSelectedGPSFile(null);
    } catch (err) {
      console.error('Error uploading file:', err);
      setError(err instanceof Error ? err.message : 'Error uploading file');
    } finally {
      setIsProcessing(false);
    }
  };

  const getUploadText = () => {
    if (buttonText) return buttonText;
    return 'Load GPS Data';
  };

  const getRequiredColumns = () => {
    return 'Required columns: Time, latitude, longitude';
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
      >
        <Upload className="h-4 w-4" />
        {getUploadText()}
      </button>

      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsOpen(false);
            }
          }}
        >
          <div 
            className="bg-slate-800 border border-slate-700 rounded-lg max-w-md w-full mx-4 text-white"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-center p-4 border-b border-slate-700">
              <h2 className="text-lg font-semibold">
                Upload GPS Data
              </h2>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-4 space-y-4">
              {error && (
                <div className="bg-red-900/50 border border-red-500 text-red-200 px-4 py-3 rounded flex items-center gap-2">
                  <div className="flex-shrink-0 h-5 w-5">⚠️</div>
                  <p className="text-sm flex-1">{error}</p>
                </div>
              )}

              <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-700 rounded-lg p-6 bg-slate-900">
                <Upload className="h-8 w-8 text-slate-400 mb-2" />
                <p className="text-sm text-slate-400 mb-2">
                  Upload GPS file
                </p>
                <div className="text-xs text-slate-500 mb-4">
                  <p>Supported formats: Parquet, CSV</p>
                  <p className="mt-1">{getRequiredColumns()}</p>
                </div>
                <input
                  type="file"
                  accept=".parquet,.csv"
                  onChange={(e) => handleFileSelect(e, false)}
                  className="block w-full text-sm text-slate-400
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-full file:border-0
                    file:text-sm file:font-semibold
                    file:bg-slate-700 file:text-slate-200
                    hover:file:bg-slate-600
                    cursor-pointer"
                />
                {selectedFile && (
                  <p className="mt-2 text-sm text-slate-400">
                    Selected: {selectedFile.name}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 mt-4">
                <button
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded"
                  disabled={isProcessing}
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpload}
                  disabled={!selectedFile || isProcessing}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded disabled:opacity-50"
                >
                  {isProcessing ? 'Processing...' : 'Upload'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default DataUploadDialog;