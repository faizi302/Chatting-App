import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';

// Configure Cloudinary (add your credentials in .env)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Multer setup for memory storage
const storage = multer.memoryStorage();
const upload = multer({ storage });

export const uploadFile = async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Determine resource type based on mime type
    let resourceType = 'raw'; // default for files
    if (file.mimetype.startsWith('image/')) resourceType = 'image';
    if (file.mimetype.startsWith('video/')) resourceType = 'video';

    // Upload to Cloudinary
    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { resource_type: resourceType },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      uploadStream.end(file.buffer);
    });

    // Map resourceType to schema enum (fix for 'raw' -> 'file')
    const mediaType = resourceType === 'raw' ? 'file' : resourceType;

    res.json({ url: result.secure_url, mediaType });
  } catch (error) {
    console.error('Upload error:', error.message); // Improved logging
    res.status(500).json({ message: 'Upload failed', details: error.message });
  }
};

// Export multer upload middleware
export { upload };