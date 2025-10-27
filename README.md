# Face Detection React App

A React.js application that demonstrates real-time face detection using your webcam. The app includes simulation mode, real face detection, and **advanced liveness detection** to distinguish between real faces and photos/videos.

## Features

- **Webcam Access**: Accesses the user's webcam with proper permissions
- **Real-time Face Detection**: Uses face-api.js for actual face detection
- **Simulation Mode**: A demo mode that simulates face detection for testing
- **Liveness Detection**: Advanced anti-spoofing to detect real vs fake faces
- **Canvas Overlay**: Draws bounding boxes around detected faces
- **Image Capture**: Captures and sends verified images to backend
- **Responsive Design**: Works on both desktop and mobile devices
- **Modern UI**: Beautiful gradient background with smooth animations

## Liveness Detection Capabilities

The liveness detection system uses multiple techniques to verify that a real person is present:

### 🔍 **Detection Methods**

1. **Blink Detection** (40% weight)
   - Monitors eye aspect ratio (EAR)
   - Detects natural blinking patterns
   - Requires at least 2 blinks for verification

2. **Head Movement Detection** (30% weight)
   - Tracks facial landmark movements
   - Detects natural head movements
   - Requires at least 3 movements for verification

3. **Time-based Validation** (30% weight)
   - Ensures sufficient video duration
   - Prevents quick photo/video attacks
   - Requires 3-4 seconds of continuous detection

### 🎯 **Verification Process**

1. **Initial Detection**: Face is detected in video stream
2. **Liveness Analysis**: Multiple factors are analyzed in real-time
3. **Score Calculation**: Weighted score based on all factors
4. **Threshold Check**: Must achieve 80%+ liveness score
5. **Image Capture**: Only captures images when verified as real
6. **Backend Integration**: Sends verified image to your backend API

## Technologies Used

- **React 19**: Latest React with hooks
- **face-api.js**: JavaScript face detection library
- **Vite**: Fast build tool and development server
- **CSS3**: Modern styling with gradients and animations

## Getting Started

### Prerequisites

- Node.js (version 18 or higher)
- npm or yarn
- A webcam-enabled device
- Modern browser with WebRTC support

### Installation

1. Clone the repository or navigate to the project directory:
```bash
cd face-detection
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:5173`

5. Grant camera permissions when prompted

## Usage

### Simulation Mode (Default)
- Click "Simulation Mode" to use the demo version
- Shows a simulated face detection box that moves around
- Perfect for testing the UI without requiring model downloads
- Works offline

### Real Detection Mode
- Click "Real Detection Mode" to use actual face detection
- Downloads face-api.js models from CDN (requires internet connection)
- Detects real faces in the video stream
- Draws green bounding boxes around detected faces

### Liveness Detection Mode ⭐
- Click "Liveness Detection" for anti-spoofing capabilities
- **Real-time liveness scoring** with visual feedback
- **Blink and head movement detection**
- **Automatic image capture** when verification passes
- **Backend integration** ready for production use

## How Liveness Detection Works

### Frontend Implementation
```jsx
// Blink detection using eye aspect ratio
const detectBlink = (landmarks) => {
  const leftEye = landmarks.slice(36, 42);
  const rightEye = landmarks.slice(42, 48);
  const avgEAR = (calculateEAR(leftEye) + calculateEAR(rightEye)) / 2;
  return avgEAR < 0.2; // Threshold for blink detection
};

// Head movement detection
const detectHeadMovement = (landmarks) => {
  const nose = landmarks[30];
  const prevNose = previousLandmarks[30];
  const movement = Math.sqrt(
    Math.pow(nose.x - prevNose.x, 2) + Math.pow(nose.y - prevNose.y, 2)
  );
  return movement > 5; // Movement threshold
};
```

### Backend Integration
```javascript
// Example API endpoint for liveness verification
app.post('/api/verify-face-base64', async (req, res) => {
  const { image, livenessScore, blinkCount, headMovements } = req.body;
  
  // Validate liveness score
  if (livenessScore < 80) {
    return res.status(400).json({
      success: false,
      error: 'Liveness verification failed'
    });
  }
  
  // Process verified image
  // Store in database, update user records, etc.
});
```

## Project Structure

```
face-detection/
├── src/
│   ├── components/
│   │   ├── FaceDetection.jsx          # Simulation mode
│   │   ├── AdvancedFaceDetection.jsx  # Real detection mode
│   │   └── LivenessDetection.jsx      # Anti-spoofing mode ⭐
│   ├── App.jsx                        # Main app component
│   ├── App.css                        # Styling
│   └── main.jsx                       # Entry point
├── public/
│   └── models/                        # Model files (if downloaded locally)
├── backend-example.js                 # Example backend API
├── package.json
└── README.md
```

## Backend Integration

The app includes a complete backend example (`backend-example.js`) that shows how to:

1. **Receive liveness verification requests**
2. **Validate liveness scores and metrics**
3. **Process and store verified images**
4. **Handle both file uploads and base64 data**

### Running the Backend Example

```bash
# Install backend dependencies
npm install express multer

# Start the backend server
node backend-example.js
```

### API Endpoints

- `POST /api/verify-face` - File upload endpoint
- `POST /api/verify-face-base64` - Base64 image endpoint
- `GET /api/health` - Health check endpoint

## Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+

## Troubleshooting

### Camera Access Issues
- Ensure your browser supports WebRTC
- Check that camera permissions are granted
- Try refreshing the page and granting permissions again

### Model Loading Issues (Real Detection Mode)
- Check your internet connection
- The models are loaded from a CDN, so firewall/proxy settings might block them
- Try switching to Simulation Mode if models fail to load

### Liveness Detection Issues
- Ensure good lighting conditions
- Move your head slightly and blink naturally
- Wait for the liveness score to reach 80%+
- Check that your face is clearly visible in the camera

### Performance Issues
- Close other applications using the camera
- Reduce browser tabs/windows
- Try Simulation Mode for better performance

## Customization

### Adjusting Liveness Thresholds
```jsx
// In LivenessDetection.jsx
const blinkThreshold = 0.2;        // Eye aspect ratio threshold
const movementThreshold = 5;       // Head movement threshold
const livenessScoreThreshold = 80; // Overall score threshold
```

### Changing Detection Weights
```jsx
const calculateLivenessScore = () => {
  let score = 0;
  if (blinkCount >= 2) score += 40;      // Blink weight
  if (headMovements >= 3) score += 30;   // Movement weight
  if (frameCount > 100) score += 30;     // Time weight
  return score;
};
```

### Backend Validation
```javascript
// Customize backend validation rules
if (livenessScore < 80 || blinkCount < 2 || headMovements < 3) {
  return res.status(400).json({
    success: false,
    error: 'Liveness verification failed'
  });
}
```

## Security Considerations

### Anti-Spoofing Techniques
- **Blink Detection**: Prevents static photo attacks
- **Head Movement**: Prevents video replay attacks
- **Time-based Validation**: Ensures sufficient interaction time
- **Real-time Analysis**: Continuous monitoring during verification

### Production Recommendations
- Use HTTPS for all API communications
- Implement rate limiting on backend endpoints
- Add additional server-side liveness validation
- Consider using specialized liveness detection services
- Implement proper error handling and logging

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly with different scenarios
5. Submit a pull request

## License

This project is open source and available under the MIT License.

## Acknowledgments

- [face-api.js](https://github.com/justadudewhohacks/face-api.js) for the face detection library
- [React](https://reactjs.org/) for the UI framework
- [Vite](https://vitejs.dev/) for the build tool
