import mongoose from 'mongoose';

const ratingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  }
}, { _id: false });

const sharedNoteSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  category: {
    type: String,
    required: true,
    enum: [
      'Operating Systems',
      'DBMS',
      'Computer Networks',
      'Data Structures',
      'Algorithms',
      'OOP',
      'System Design',
      'Web Development',
      'Machine Learning',
      'Aptitude',
      'Verbal',
      'Interview Tips',
      'Other'
    ]
  },
  tags: [{
    type: String,
    trim: true
  }],
  filePath: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  fileType: {
    type: String,
    enum: ['pdf', 'docx', 'doc', 'jpg', 'jpeg', 'png', 'txt'],
    required: true
  },
  fileSize: {
    type: Number, // in bytes
    required: true
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  uploaderName: {
    type: String,
    required: true
  },
  downloads: {
    type: Number,
    default: 0
  },
  views: {
    type: Number,
    default: 0
  },
  ratings: [ratingSchema],
  averageRating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  totalRatings: {
    type: Number,
    default: 0
  },
  isApproved: {
    type: Boolean,
    default: true // Auto-approve for now, can add moderation later
  }
}, {
  timestamps: true
});

// Indexes for faster queries
sharedNoteSchema.index({ category: 1, createdAt: -1 });
sharedNoteSchema.index({ uploadedBy: 1 });
sharedNoteSchema.index({ averageRating: -1 });
sharedNoteSchema.index({ title: 'text', description: 'text', tags: 'text' });

// Method to calculate average rating
sharedNoteSchema.methods.calculateAverageRating = function() {
  if (this.ratings.length === 0) {
    this.averageRating = 0;
    this.totalRatings = 0;
  } else {
    const sum = this.ratings.reduce((acc, r) => acc + r.rating, 0);
    this.averageRating = Math.round((sum / this.ratings.length) * 10) / 10;
    this.totalRatings = this.ratings.length;
  }
  return this;
};

const SharedNote = mongoose.model('SharedNote', sharedNoteSchema);

export default SharedNote;
