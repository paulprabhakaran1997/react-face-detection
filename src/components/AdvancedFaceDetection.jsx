import React, { useEffect, useRef, useState } from 'react';
import * as faceapi from 'face-api.js';

const AdvancedFaceDetection = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);

  useEffect(() => {
    const loadModels = async () => {
      try {
        setIsLoading(true);
        
        // Load face-api.js models from CDN
        const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';
        
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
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
      // Cleanup: stop all tracks when component unmounts
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, [modelsLoaded]);

  useEffect(() => {
    if (!modelsLoaded || !videoRef.current) return;

    const handleVideoPlay = () => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      
      if (!canvas || !video) return;

      // Set canvas size to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const detectFaces = async () => {
        if (video.paused || video.ended) return;

        try {
          // Detect faces in the video frame
          const detections = await faceapi
            .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks();

          // Clear previous drawings
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Draw detections
          if (detections.length > 0) {
            // Resize detections to match canvas size
            const resizedDetections = faceapi.resizeResults(detections, {
              width: canvas.width,
              height: canvas.height
            });

            // Draw face detection boxes
            resizedDetections.forEach(detection => {
              const box = detection.detection.box;
              const drawBox = new faceapi.draw.DrawBox(box, {
                label: 'Face',
                lineWidth: 2,
                boxColor: '#00ff00',
                labelSize: 16,
                labelColor: '#ffffff'
              });
              drawBox.draw(canvas);
            });
          }
        } catch (err) {
          console.error('Error detecting faces:', err);
        }

        // Continue detection loop
        requestAnimationFrame(detectFaces);
      };

      // Start detection loop
      detectFaces();
    };

    const video = videoRef.current;
    video.addEventListener('play', handleVideoPlay);

    return () => {
      video.removeEventListener('play', handleVideoPlay);
    };
  }, [modelsLoaded]);

  if (isLoading) {
    return (
      <div className="face-detection-container">
        <div className="loading">Loading face detection models...</div>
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
        <p>Real face detection is active! Look at the camera to see detection boxes.</p>
        <p className="note">
          This version uses face-api.js with real face detection capabilities.
        </p>
      </div>
    </div>
  );
};

export default AdvancedFaceDetection; 