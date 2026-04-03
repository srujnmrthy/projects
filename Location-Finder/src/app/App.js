import React, { useState, useEffect } from 'react';
import axios from 'axios';

function App() {
  const [serverStatus, setServerStatus] = useState('connecting');
  const [serverPort, setServerPort] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    // Listen for server status updates
    const unsubscribe = window.electron.pythonServer.onStatus((status) => {
      setServerStatus(status.status);
      if (status.port) {
        setServerPort(status.port);
      }
      if (status.message) {
        setMessage(status.message);
      }
    });

    return () => unsubscribe();
  }, []);

  const uploadFile = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('file_type', 'gps');

    try {
      const response = await axios.post(
        `http://localhost:${serverPort}/upload/`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      if (response.data.success) {
        setMessage('File uploaded successfully');
        // Handle the response data
        console.log('Upload response:', response.data);
      }
    } catch (error) {
      setMessage(`Upload error: ${error.message}`);
    }
  };

  const openFileDialog = async () => {
    const result = await window.electron.fileSystem.openFileDialog({
      title: 'Select a data file',
      filters: [
        { name: 'Parquet Files', extensions: ['parquet'] },
        { name: 'All Files', extensions: ['*'] }
      ],
      properties: ['openFile']
    });

    if (!result.canceled && result.filePaths.length > 0) {
      // Handle the selected file
      console.log('Selected file:', result.filePaths[0]);
    }
  };

  const restartServer = async () => {
    const success = await window.electron.pythonServer.restart();
    if (success) {
      setMessage('Server restart initiated');
    } else {
      setMessage('Failed to restart server');
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Telemetry Data Viewer</h1>
        
        <div className="status-section">
          <h3>Server Status: {serverStatus}</h3>
          {serverPort && <p>Running on port: {serverPort}</p>}
          {message && <p className="message">{message}</p>}
        </div>

        <div className="controls">
          <button onClick={openFileDialog}>Open File</button>
          <input
            type="file"
            accept=".parquet"
            onChange={uploadFile}
            style={{ display: 'none' }}
            id="file-upload"
          />
          <label htmlFor="file-upload" className="button">
            Upload File
          </label>
          <button onClick={restartServer}>Restart Server</button>
        </div>

        {serverStatus === 'ready' && (
          <div className="content">
            {/* Your main app content goes here */}
            <p>Server is ready. You can start uploading and processing files.</p>
          </div>
        )}
      </header>
    </div>
  );
}

export default App;