import express from 'express';
import mongoose from 'mongoose';

const app = express();
const PORT = 3002;

// MongoDB Connection
mongoose.connect('mongodb://localhost:27017/skilltwin')
  .then(() => {
    console.log('✅ Connected to MongoDB');
  })
  .catch((error) => {
    console.error('❌ MongoDB connection error:', error);
  });

// Simple route
app.get('/test', (req, res) => {
  res.json({ message: 'Server is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Test server running on port ${PORT}`);
  console.log('Server is stable and listening for requests');
});

// Keep alive
setInterval(() => {
  console.log('Server heartbeat:', new Date().toISOString());
}, 30000); // Log every 30 seconds
