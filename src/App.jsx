import React, { useState } from 'react'
import FaceDetection from './components/FaceDetection'
import AdvancedFaceDetection from './components/AdvancedFaceDetection'
import LivenessDetection from './components/LivenessDetection'
import AccurateLivenessDetection from './components/AccurateLivenessDetection'
import './App.css'

function App() {
  const [mode, setMode] = useState('simulation'); // 'simulation', 'real', 'liveness', 'accurate'

  const getModeComponent = () => {
    switch (mode) {
      case 'simulation':
        return <FaceDetection />;
      case 'real':
        return <AdvancedFaceDetection />;
      case 'liveness':
        return <LivenessDetection />;
      case 'accurate':
        return <AccurateLivenessDetection />;
      default:
        return <FaceDetection />;
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Face Detection App</h1>
        <p>Real-time face detection using your webcam</p>
        <div className="toggle-container">
          <button 
            className={`toggle-btn ${mode === 'simulation' ? 'active' : ''}`}
            onClick={() => setMode('simulation')}
          >
            Simulation Mode
          </button>
          <button 
            className={`toggle-btn ${mode === 'real' ? 'active' : ''}`}
            onClick={() => setMode('real')}
          >
            Real Detection Mode
          </button>
          <button 
            className={`toggle-btn ${mode === 'liveness' ? 'active' : ''}`}
            onClick={() => setMode('liveness')}
          >
            Liveness Detection
          </button>
          <button 
            className={`toggle-btn ${mode === 'accurate' ? 'active' : ''}`}
            onClick={() => setMode('accurate')}
          >
            Accurate Liveness
          </button>
        </div>
      </header>
      <main>
        {getModeComponent()}
      </main>
    </div>
  )
}

export default App
