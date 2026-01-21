import express from 'express';
import mongoose from 'mongoose';

const app = express();
const PORT = 3001;

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

async function start() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect('mongodb://localhost:27017/skilltwin');
    console.log('✅ Connected to MongoDB');
    
    console.log(`Starting server on port ${PORT}...`);
    const server = app.listen(PORT, () => {
      console.log(`✅ Server running on port ${PORT}`);
    });
    
    server.on('error', (err) => {
      console.error('Server error:', err);
    });
    
    console.log('Setup complete');
  } catch (error) {
    console.error('❌ Failed:', error);
    process.exit(1);
  }
}

start();

console.log('After start() call');

process.on('exit', (code) => {
  console.log(`Process exiting with code: ${code}`);
});

process.on('beforeExit', (code) => {
  console.log(`Before exit with code: ${code}`);
});
