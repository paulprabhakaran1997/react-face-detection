import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as faceapi from 'face-api.js';

const LivenessDetection = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [isLivenessCheck, setIsLivenessCheck] = useState(false);
  const [livenessScore, setLivenessScore] = useState(0);
  const [capturedImage, setCapturedImage] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);

  // Liveness detection state - using refs for better performance
  const blinkCountRef = useRef(0);
  const headMovementsRef = useRef(0);
  const frameCountRef = useRef(0);
  const previousLandmarksRef = useRef(null);
  const lastBlinkTimeRef = useRef(0);
  const lastMovementTimeRef = useRef(0);
  const blinkHistoryRef = useRef([]);
  const movementHistoryRef = useRef([]);

  // State for UI updates
  const [blinkCount, setBlinkCount] = useState(0);
  const [headMovements, setHeadMovements] = useState(0);

  useEffect(() => {
    const loadModels = async () => {
      try {
        setIsLoading(true);
        
        // Load face-api.js models from CDN
        const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';
        
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        ]);
        
        setModelsLoaded(true);
        setIsLoading(false);
      } catch (err) {
        console.error('Error loading models:', err);
        setError('Failed to load face detection models. Please check your internet connection.');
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
          video: { 
            width: 640, 
            height: 480,
            facingMode: 'user'
          } 
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error('Error accessing webcam:', err);
        setError('Failed to access webcam. Please ensure camera permissions are granted.');
      }
    };

    startVideo();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, [modelsLoaded]);

  // Improved blink detection with validation
  const detectBlink = useCallback((landmarks) => {
    try {
      // Get eye landmarks (points 36-47 for left eye, 42-53 for right eye)
      const leftEye = landmarks.slice(36, 42);
      const rightEye = landmarks.slice(42, 48);
      
      // Calculate eye aspect ratio (EAR)
      const leftEAR = calculateEAR(leftEye);
      const rightEAR = calculateEAR(rightEye);
      const avgEAR = (leftEAR + rightEAR) / 2;
      
      const currentTime = Date.now();
      
      // Add to history for validation
      blinkHistoryRef.current.push({ time: currentTime, ear: avgEAR });
      
      // Keep only last 10 measurements
      if (blinkHistoryRef.current.length > 10) {
        blinkHistoryRef.current.shift();
      }
      
      // More strict blink detection
      const blinkThreshold = 0.2; // More strict threshold
      const minBlinkDuration = 100; // Minimum blink duration in ms
      const maxBlinkDuration = 400; // Maximum blink duration in ms
      const debounceTime = 1000; // Minimum time between blinks
      
      // Check if enough time has passed since last blink
      if (currentTime - lastBlinkTimeRef.current < debounceTime) {
        return false;
      }
      
      // Check if current EAR is below threshold (eyes closed)
      if (avgEAR < blinkThreshold) {
        // Check if this is a real blink by looking at history
        const recentHistory = blinkHistoryRef.current.slice(-5);
        const avgRecentEAR = recentHistory.reduce((sum, item) => sum + item.ear, 0) / recentHistory.length;
        
        // Only count if there was a significant change from normal state
        if (avgRecentEAR > 0.25 && avgEAR < 0.2) {
          // Validate blink duration
          const blinkStartTime = currentTime;
          setTimeout(() => {
            const endTime = Date.now();
            const duration = endTime - blinkStartTime;
            
            if (duration >= minBlinkDuration && duration <= maxBlinkDuration) {
              lastBlinkTimeRef.current = endTime;
              blinkCountRef.current += 1;
              setBlinkCount(blinkCountRef.current);
              console.log('✅ Real blink detected!', { duration, ear: avgEAR });
            }
          }, 50);
          
          return true;
        }
      }
      
      return false;
    } catch (err) {
      console.error('Error in blink detection:', err);
      return false;
    }
  }, []);

  const calculateEAR = useCallback((eye) => {
    try {
      // Eye Aspect Ratio calculation
      const A = Math.sqrt(Math.pow(eye[1].y - eye[5].y, 2) + Math.pow(eye[1].x - eye[5].x, 2));
      const B = Math.sqrt(Math.pow(eye[2].y - eye[4].y, 2) + Math.pow(eye[2].x - eye[4].x, 2));
      const C = Math.sqrt(Math.pow(eye[0].y - eye[3].y, 2) + Math.pow(eye[0].x - eye[3].x, 2));
      
      return (A + B) / (2.0 * C);
    } catch (err) {
      return 0.3; // Default value if calculation fails
    }
  }, []);

  // Improved head movement detection with validation
  const detectHeadMovement = useCallback((landmarks) => {
    try {
      if (!previousLandmarksRef.current) {
        previousLandmarksRef.current = landmarks;
        return false;
      }

      // Calculate movement of multiple facial points for better accuracy
      const nose = landmarks[30]; // nose tip
      const leftEye = landmarks[36]; // left eye corner
      const rightEye = landmarks[45]; // right eye corner
      const prevNose = previousLandmarksRef.current[30];
      const prevLeftEye = previousLandmarksRef.current[36];
      const prevRightEye = previousLandmarksRef.current[45];
      
      // Calculate movement for multiple points
      const noseMovement = Math.sqrt(
        Math.pow(nose.x - prevNose.x, 2) + Math.pow(nose.y - prevNose.y, 2)
      );
      const leftEyeMovement = Math.sqrt(
        Math.pow(leftEye.x - prevLeftEye.x, 2) + Math.pow(leftEye.y - prevLeftEye.y, 2)
      );
      const rightEyeMovement = Math.sqrt(
        Math.pow(rightEye.x - prevRightEye.x, 2) + Math.pow(rightEye.y - prevRightEye.y, 2)
      );
      
      // Average movement across multiple points
      const avgMovement = (noseMovement + leftEyeMovement + rightEyeMovement) / 3;
      
      previousLandmarksRef.current = landmarks;
      
      const currentTime = Date.now();
      
      // Add to history for validation
      movementHistoryRef.current.push({ time: currentTime, movement: avgMovement });
      
      // Keep only last 10 measurements
      if (movementHistoryRef.current.length > 10) {
        movementHistoryRef.current.shift();
      }
      
      // More strict movement detection
      const movementThreshold = 5; // Higher threshold for real movement
      const debounceTime = 800; // Minimum time between movements
      
      // Check if enough time has passed since last movement
      if (currentTime - lastMovementTimeRef.current < debounceTime) {
        return false;
      }
      
      // Check if movement is significant
      if (avgMovement > movementThreshold) {
        // Validate movement by checking if it's sustained
        const recentHistory = movementHistoryRef.current.slice(-3);
        const avgRecentMovement = recentHistory.reduce((sum, item) => sum + item.movement, 0) / recentHistory.length;
        
        // Only count if there's sustained movement
        if (avgRecentMovement > movementThreshold * 0.7) {
          lastMovementTimeRef.current = currentTime;
          headMovementsRef.current += 1;
          setHeadMovements(headMovementsRef.current);
          console.log('✅ Real head movement detected!', { movement: avgMovement });
          return true;
        }
      }
      
      return false;
    } catch (err) {
      console.error('Error in head movement detection:', err);
      return false;
    }
  }, []);

  const calculateLivenessScore = useCallback(() => {
    let score = 0;
    
    // Blink detection (40% weight)
    if (blinkCountRef.current >= 1) {
      score += 40;
    }
    
    // Head movement detection (30% weight)
    if (headMovementsRef.current >= 1) {
      score += 30;
    }
    
    // Time-based validation (30% weight)
    if (frameCountRef.current > 30) {
      score += 30;
    }
    
    return score;
  }, []);

  // Update liveness score more frequently
  useEffect(() => {
    const score = calculateLivenessScore();
    setLivenessScore(score);
    
    // Start liveness check after initial detection
    if (score > 0 && !isLivenessCheck) {
      setIsLivenessCheck(true);
    }
  }, [blinkCount, headMovements, calculateLivenessScore, isLivenessCheck]);

  const captureImage = () => {
    if (!videoRef.current) return;
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    
    ctx.drawImage(videoRef.current, 0, 0);
    
    // Convert to base64 for sending to backend
    const imageData = canvas.toDataURL('image/jpeg', 0.8);
    setCapturedImage(imageData);
    
    // Simulate sending to backend
    sendToBackend(imageData);
  };

  const sendToBackend = async (imageData) => {
    setIsCapturing(true);
    
    try {
      // Simulate API call to backend
      console.log('Sending image to backend...', imageData.substring(0, 100) + '...');
      
      // Here you would make an actual API call:
      // const response = await fetch('/api/verify-face-base64', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ 
      //     image: imageData,
      //     livenessScore: livenessScore,
      //     blinkCount: blinkCountRef.current,
      //     headMovements: headMovementsRef.current
      //   })
      // });
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      alert('✅ Face verification successful! Image captured and sent to backend.');
      
    } catch (err) {
      console.error('Error sending to backend:', err);
      alert('❌ Error sending image to backend. Please try again.');
    } finally {
      setIsCapturing(false);
    }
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
          // Use only essential detection for better performance
          const detections = await faceapi
            .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks();

          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          if (detections.length > 0) {
            const detection = detections[0]; // Focus on first face
            const landmarks = detection.landmarks.positions;
            
            // Liveness detection
            if (landmarks) {
              detectBlink(landmarks);
              detectHeadMovement(landmarks);
              frameCountRef.current += 1;
            }

            // Draw detection box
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

        // Faster detection loop
        requestAnimationFrame(detectFaces);
      };

      detectFaces();
    };

    const video = videoRef.current;
    video.addEventListener('play', handleVideoPlay);

    return () => {
      video.removeEventListener('play', handleVideoPlay);
    };
  }, [modelsLoaded, livenessScore, detectBlink, detectHeadMovement]);

  if (isLoading) {
    return (
      <div className="face-detection-container">
        <div className="loading">Loading liveness detection models...</div>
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
          <h3>Liveness Detection</h3>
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
              ⚠️ Please move your head slightly and blink naturally to verify liveness.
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
          This system detects blinks, head movements, and analyzes facial features 
          to distinguish between real faces and photos/videos.
        </p>
      </div>
    </div>
  );
};

export default LivenessDetection; 