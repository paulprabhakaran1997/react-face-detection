import React, { useEffect, useRef, useState } from 'react';

const FaceDetection = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isDetecting, setIsDetecting] = useState(false);

  useEffect(() => {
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
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Error accessing webcam:', err);
        setError('Failed to access webcam. Please ensure camera permissions are granted.');
        setIsLoading(false);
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
  }, []);

  useEffect(() => {
    if (isLoading || error || !videoRef.current) return;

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
          // Create a temporary canvas to get image data
          const tempCanvas = document.createElement('canvas');
          const tempCtx = tempCanvas.getContext('2d');
          tempCanvas.width = video.videoWidth;
          tempCanvas.height = video.videoHeight;
          
          // Draw video frame to temp canvas
          tempCtx.drawImage(video, 0, 0);
          
          // Get image data for processing
          const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
          
          // Simple face detection simulation
          // In a real implementation, you would use a proper face detection library
          const faces = simulateFaceDetection(imageData, tempCanvas.width, tempCanvas.height);
          
          // Clear previous drawings
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Draw face detection boxes
          faces.forEach(face => {
            ctx.strokeStyle = '#00ff00';
            ctx.lineWidth = 3;
            ctx.strokeRect(face.x, face.y, face.width, face.height);
            
            // Add label
            ctx.fillStyle = '#00ff00';
            ctx.font = '16px Arial';
            ctx.fillText('Face', face.x, face.y - 5);
          });

          setIsDetecting(true);
        } catch (err) {
          console.error('Error in face detection:', err);
        }

        // Continue detection loop
        requestAnimationFrame(detectFaces);
      };

      // Start detection loop
      detectFaces();
    };

    video.addEventListener('play', handleVideoPlay);

    return () => {
      video.removeEventListener('play', handleVideoPlay);
    };
  }, [isLoading, error]);

  // Simple face detection simulation
  // This is a placeholder - in a real app you'd use a proper face detection library
  const simulateFaceDetection = (imageData, width, height) => {
    const faces = [];
    
    // Simulate detecting a face in the center of the frame
    // This is just for demonstration purposes
    const centerX = width / 2 - 50;
    const centerY = height / 2 - 50;
    
    // Add some randomness to make it look more realistic
    const offsetX = Math.sin(Date.now() * 0.001) * 10;
    const offsetY = Math.cos(Date.now() * 0.001) * 10;
    
    faces.push({
      x: centerX + offsetX,
      y: centerY + offsetY,
      width: 100,
      height: 100
    });
    
    return faces;
  };

  if (isLoading) {
    return (
      <div className="face-detection-container">
        <div className="loading">Accessing webcam...</div>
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
        <p>
          {isDetecting 
            ? 'Face detection is active! Look at the camera to see detection boxes.'
            : 'Starting face detection...'
          }
        </p>
        <p className="note">
          Note: This is a simulation. For real face detection, you would need to integrate 
          a proper face detection library like face-api.js with model files.
        </p>
      </div>
    </div>
  );
};

export default FaceDetection; 