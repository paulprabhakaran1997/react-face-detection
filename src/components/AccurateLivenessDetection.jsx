import React, { useEffect, useRef, useState } from 'react';
import * as faceapi from 'face-api.js';

const AccurateLivenessDetection = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [livenessScore, setLivenessScore] = useState(0);
  const [isCapturing, setIsCapturing] = useState(false);

  // Accurate detection state
  const [blinkCount, setBlinkCount] = useState(0);
  const [headMovements, setHeadMovements] = useState(0);
  const [frameCount, setFrameCount] = useState(0);
  
  // Refs for tracking
  const previousLandmarksRef = useRef(null);
  const lastBlinkTimeRef = useRef(0);
  const lastMovementTimeRef = useRef(0);
  const blinkHistoryRef = useRef([]);
  const movementHistoryRef = useRef([]);

  useEffect(() => {
    const loadModels = async () => {
      try {
        setIsLoading(true);
        const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';
        
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        ]);
        
        setModelsLoaded(true);
        setIsLoading(false);
      } catch (err) {
        console.error('Error loading models:', err);
        setError('Failed to load face detection models.');
        setIsLoading(false);
      }
    };

    loadModels();
  }, []);

  useEffect(() => {
    if (!modelsLoaded) return;

    const startVideo = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 640, height: 480, facingMode: 'user' } 
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        setError('Failed to access webcam. Please ensure camera permissions are granted.');
      }
    };

    startVideo();

    return () => {
      if (videoRef.current?.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, [modelsLoaded]);

  // Accurate blink detection
  const detectBlink = (landmarks) => {
    try {
      const leftEye = landmarks.slice(36, 42);
      const rightEye = landmarks.slice(42, 48);
      
      const leftEAR = calculateEAR(leftEye);
      const rightEAR = calculateEAR(rightEye);
      const avgEAR = (leftEAR + rightEAR) / 2;
      
      const currentTime = Date.now();
      
      // Add to history
      blinkHistoryRef.current.push({ time: currentTime, ear: avgEAR });
      if (blinkHistoryRef.current.length > 10) {
        blinkHistoryRef.current.shift();
      }
      
      // Strict blink detection
      const blinkThreshold = 0.2;
      const debounceTime = 1500; // 1.5 seconds between blinks
      
      // Check debounce
      if (currentTime - lastBlinkTimeRef.current < debounceTime) {
        return false;
      }
      
      // Check if eyes are closed
      if (avgEAR < blinkThreshold) {
        // Validate it's a real blink by checking history
        const recentHistory = blinkHistoryRef.current.slice(-5);
        const avgRecentEAR = recentHistory.reduce((sum, item) => sum + item.ear, 0) / recentHistory.length;
        
        // Only count if there was a significant change from normal state
        if (avgRecentEAR > 0.25 && avgEAR < 0.2) {
          lastBlinkTimeRef.current = currentTime;
          setBlinkCount(prev => prev + 1);
          console.log('✅ Real blink detected!', { ear: avgEAR });
          return true;
        }
      }
      
      return false;
    } catch (err) {
      return false;
    }
  };

  const calculateEAR = (eye) => {
    try {
      const A = Math.sqrt(Math.pow(eye[1].y - eye[5].y, 2) + Math.pow(eye[1].x - eye[5].x, 2));
      const B = Math.sqrt(Math.pow(eye[2].y - eye[4].y, 2) + Math.pow(eye[2].x - eye[4].x, 2));
      const C = Math.sqrt(Math.pow(eye[0].y - eye[3].y, 2) + Math.pow(eye[0].x - eye[3].x, 2));
      return (A + B) / (2.0 * C);
    } catch (err) {
      return 0.3;
    }
  };

  // Accurate head movement detection
  const detectHeadMovement = (landmarks) => {
    try {
      if (!previousLandmarksRef.current) {
        previousLandmarksRef.current = landmarks;
        return false;
      }

      const nose = landmarks[30];
      const prevNose = previousLandmarksRef.current[30];
      
      const movement = Math.sqrt(
        Math.pow(nose.x - prevNose.x, 2) + Math.pow(nose.y - prevNose.y, 2)
      );
      
      previousLandmarksRef.current = landmarks;
      
      const currentTime = Date.now();
      
      // Add to history
      movementHistoryRef.current.push({ time: currentTime, movement });
      if (movementHistoryRef.current.length > 10) {
        movementHistoryRef.current.shift();
      }
      
      // Strict movement detection
      const movementThreshold = 8; // Higher threshold
      const debounceTime = 1200; // 1.2 seconds between movements
      
      // Check debounce
      if (currentTime - lastMovementTimeRef.current < debounceTime) {
        return false;
      }
      
      // Check if movement is significant
      if (movement > movementThreshold) {
        // Validate sustained movement
        const recentHistory = movementHistoryRef.current.slice(-3);
        const avgRecentMovement = recentHistory.reduce((sum, item) => sum + item.movement, 0) / recentHistory.length;
        
        if (avgRecentMovement > movementThreshold * 0.6) {
          lastMovementTimeRef.current = currentTime;
          setHeadMovements(prev => prev + 1);
          console.log('✅ Real head movement detected!', { movement });
          return true;
        }
      }
      
      return false;
    } catch (err) {
      return false;
    }
  };

  // Calculate liveness score
  useEffect(() => {
    let score = 0;
    
    if (blinkCount >= 1) score += 40;
    if (headMovements >= 1) score += 30;
    if (frameCount > 30) score += 30;
    
    setLivenessScore(score);
  }, [blinkCount, headMovements, frameCount]);

  const captureImage = () => {
    if (!videoRef.current) return;
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    
    ctx.drawImage(videoRef.current, 0, 0);
    const imageData = canvas.toDataURL('image/jpeg', 0.8);
    
    setIsCapturing(true);
    
    // Simulate backend call
    setTimeout(() => {
      alert('✅ Face verification successful! Image captured and sent to backend.');
      setIsCapturing(false);
    }, 1000);
  };

  useEffect(() => {
    if (!modelsLoaded || !videoRef.current) return;

    const handleVideoPlay = () => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      
      if (!canvas || !video) return;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const detectFaces = async () => {
        if (video.paused || video.ended) return;

        try {
          const detections = await faceapi
            .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks();

          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          if (detections.length > 0) {
            const detection = detections[0];
            const landmarks = detection.landmarks.positions;
            
            if (landmarks) {
              detectBlink(landmarks);
              detectHeadMovement(landmarks);
              setFrameCount(prev => prev + 1);
            }

            const resizedDetections = faceapi.resizeResults(detections, {
              width: canvas.width,
              height: canvas.height
            });

            resizedDetections.forEach(detection => {
              const box = detection.detection.box;
              const drawBox = new faceapi.draw.DrawBox(box, {
                label: `Liveness: ${livenessScore}%`,
                lineWidth: 2,
                boxColor: livenessScore >= 80 ? '#00ff00' : livenessScore >= 50 ? '#ffff00' : '#ff0000',
                labelSize: 16,
                labelColor: '#ffffff'
              });
              drawBox.draw(canvas);
            });
          }
        } catch (err) {
          console.error('Error detecting faces:', err);
        }

        requestAnimationFrame(detectFaces);
      };

      detectFaces();
    };

    const video = videoRef.current;
    video.addEventListener('play', handleVideoPlay);

    return () => {
      video.removeEventListener('play', handleVideoPlay);
    };
  }, [modelsLoaded, livenessScore]);

  if (isLoading) {
    return (
      <div className="face-detection-container">
        <div className="loading">Loading accurate liveness detection...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="face-detection-container">
        <div className="error">{error}</div>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="face-detection-container">
      <div className="video-container">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          style={{ display: 'block' }}
        />
        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            pointerEvents: 'none'
          }}
        />
      </div>
      
      <div className="controls">
        <div className="liveness-info">
          <h3>Accurate Liveness Detection</h3>
          <div className="metrics">
            <div className="metric">
              <span>Liveness Score:</span>
              <span className={`score ${livenessScore >= 80 ? 'high' : livenessScore >= 50 ? 'medium' : 'low'}`}>
                {livenessScore}%
              </span>
            </div>
            <div className="metric">
              <span>Blinks Detected:</span>
              <span>{blinkCount}</span>
            </div>
            <div className="metric">
              <span>Head Movements:</span>
              <span>{headMovements}</span>
            </div>
          </div>
          
          {livenessScore >= 80 && (
            <div className="success-message">
              ✅ Liveness verification passed! You can capture the image.
            </div>
          )}
          
          {livenessScore < 80 && livenessScore > 0 && (
            <div className="warning-message">
              ⚠️ Please blink naturally and move your head slightly to verify liveness.
            </div>
          )}
        </div>
        
        <button 
          className={`capture-btn ${livenessScore >= 80 ? 'active' : 'disabled'}`}
          onClick={captureImage}
          disabled={livenessScore < 80 || isCapturing}
        >
          {isCapturing ? 'Capturing...' : 'Capture & Send to Backend'}
        </button>
        
        <p className="note">
          This system uses strict validation to prevent false positives. 
          Only real blinks and head movements will be counted.
        </p>
      </div>
    </div>
  );
};

export default AccurateLivenessDetection; 