// Example Backend API for Liveness Detection
// This is a Node.js/Express example showing how to handle the frontend requests

const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001;

// Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'face-' + uniqueSuffix + '.jpg');
  }
});

const upload = multer({ storage: storage });

// Liveness Detection API Endpoint
app.post('/api/verify-face', upload.single('image'), async (req, res) => {
  try {
    const { livenessScore, blinkCount, headMovements } = req.body;
    const imageFile = req.file;
    
    console.log('Received liveness verification request:');
    console.log('- Liveness Score:', livenessScore);
    console.log('- Blink Count:', blinkCount);
    console.log('- Head Movements:', headMovements);
    console.log('- Image saved as:', imageFile?.filename);

    // Validate liveness score
    if (livenessScore < 80) {
      return res.status(400).json({
        success: false,
        error: 'Liveness verification failed',
        details: {
          score: livenessScore,
          required: 80,
          reason: 'Insufficient liveness score'
        }
      });
    }

    // Additional validation checks
    if (blinkCount < 2) {
      return res.status(400).json({
        success: false,
        error: 'Liveness verification failed',
        details: {
          reason: 'Insufficient blink detection',
          blinks: blinkCount,
          required: 2
        }
      });
    }

    if (headMovements < 3) {
      return res.status(400).json({
        success: false,
        error: 'Liveness verification failed',
        details: {
          reason: 'Insufficient head movement detection',
          movements: headMovements,
          required: 3
        }
      });
    }

    // Here you would typically:
    // 1. Process the image with additional AI models
    // 2. Store the verified image in a secure location
    // 3. Update user records
    // 4. Send notifications

    // Simulate additional processing
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Success response
    res.json({
      success: true,
      message: 'Face verification successful',
      data: {
        imageId: imageFile?.filename,
        livenessScore: parseInt(livenessScore),
        verificationTime: new Date().toISOString(),
        confidence: 'high'
      }
    });

  } catch (error) {
    console.error('Error processing liveness verification:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message
    });
  }
});

// Alternative endpoint for base64 image data
app.post('/api/verify-face-base64', async (req, res) => {
  try {
    const { image, livenessScore, blinkCount, headMovements } = req.body;
    
    console.log('Received base64 liveness verification request');
    console.log('- Liveness Score:', livenessScore);
    console.log('- Blink Count:', blinkCount);
    console.log('- Head Movements:', headMovements);
    console.log('- Image data length:', image?.length || 0);

    // Validate input
    if (!image || !image.startsWith('data:image/')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid image data'
      });
    }

    // Convert base64 to file
    const base64Data = image.replace(/^data:image\/[a-z]+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    
    // Save image
    const filename = `face-${Date.now()}-${Math.round(Math.random() * 1E9)}.jpg`;
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    fs.writeFileSync(path.join(uploadDir, filename), buffer);

    // Validate liveness score
    if (livenessScore < 80) {
      return res.status(400).json({
        success: false,
        error: 'Liveness verification failed',
        details: {
          score: livenessScore,
          required: 80,
          reason: 'Insufficient liveness score'
        }
      });
    }

    // Success response
    res.json({
      success: true,
      message: 'Face verification successful',
      data: {
        imageId: filename,
        livenessScore: parseInt(livenessScore),
        verificationTime: new Date().toISOString(),
        confidence: 'high'
      }
    });

  } catch (error) {
    console.error('Error processing base64 liveness verification:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Liveness Detection API'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Liveness Detection API running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  console.log(`Verify face: http://localhost:${PORT}/api/verify-face`);
});

module.exports = app; 