/**
 * SkillForge AI - Database Configuration
 * MongoDB Atlas connection using Mongoose
 */

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI;
    const fallbackURI = process.env.MONGODB_URI_FALLBACK;

    if (!mongoURI) {
      throw new Error('MONGODB_URI is not defined in environment variables');
    }

    const buildOptions = (uri) => {
      const isSrv = uri.startsWith('mongodb+srv://');
      return {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        tls: isSrv,
        tlsAllowInvalidCertificates:
          isSrv && process.env.MONGODB_TLS_INSECURE === 'true'
      };
    };

    const connectWithUri = async (uri) => {
      const options = buildOptions(uri);
      return mongoose.connect(uri, options);
    };

    let conn;
    try {
      conn = await connectWithUri(mongoURI);
    } catch (primaryError) {
      if (fallbackURI) {
        console.warn(
          '⚠️ Primary MongoDB connection failed. Attempting fallback URI...'
        );
        conn = await connectWithUri(fallbackURI);
      } else {
        throw primaryError;
      }
    }

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

    // Connection event listeners
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ MongoDB disconnected. Attempting to reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('✅ MongoDB reconnected');
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('MongoDB connection closed through app termination');
      process.exit(0);
    });

    return conn;
  } catch (error) {
    console.error('❌ Error connecting to MongoDB:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
