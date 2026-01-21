import mongoose from 'mongoose';

// MongoDB connection with caching
let cachedDb = null;

async function connectDB() {
  if (cachedDb && mongoose.connection.readyState === 1) {
    return cachedDb;
  }

  const uri = process.env.MONGODB_URI;
  
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    maxPoolSize: 10,
  });

  cachedDb = mongoose.connection;
  return cachedDb;
}

// Main serverless handler
export default async function handler(req, res) {
  try {
    // Connect to MongoDB
    await connectDB();
    
    // Import the Express app
    const { default: createApp } = await import('../src/app.js');
    const app = createApp();
    
    // Handle the request
    return app(req, res);
  } catch (error) {
    console.error('Serverless handler error:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      message: error.message
    });
  }
}
