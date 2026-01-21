import mongoose from 'mongoose';

// Connect to MongoDB
await mongoose.connect('mongodb://localhost:27017/skilltwin');

console.log('✅ Connected to MongoDB');

// Import model
const RecruiterProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  company: {
    type: String,
    default: '',
    trim: true
  },
  companyDescription: {
    type: String,
    default: ''
  },
  companyWebsite: {
    type: String,
    default: ''
  },
  companyLocation: {
    type: String,
    default: ''
  },
  companySize: {
    type: String,
    enum: ['1-10', '11-50', '51-200', '201-500', '500+'],
    default: '11-50'
  },
  industry: {
    type: String,
    default: 'Technology'
  },
  position: {
    type: String,
    default: ''
  },
  department: {
    type: String,
    default: ''
  },
  linkedinUrl: {
    type: String,
    default: ''
  },
  phone: {
    type: String,
    default: ''
  },
  profileComplete: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

const RecruiterProfile = mongoose.model('RecruiterProfile', RecruiterProfileSchema);

// Test creating a profile
const userId = '696fd9fe75a4fd5bad194522';

try {
  let profile = await RecruiterProfile.findOne({ userId });
  
  if (!profile) {
    console.log('Creating new profile...');
    profile = new RecruiterProfile({
      userId,
      company: '',
      profileComplete: false
    });
    await profile.save();
    console.log('✅ Profile created:', profile);
  } else {
    console.log('✅ Profile found:', profile);
  }
} catch (error) {
  console.error('❌ Error:', error.message);
  console.error('Full error:', error);
}

mongoose.connection.close();
