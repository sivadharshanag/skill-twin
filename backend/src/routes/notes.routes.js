import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import SharedNote from '../models/SharedNote.model.js';
import { authenticate } from '../middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = express.Router();

// Configure multer for notes upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/notes');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `note-${uniqueSuffix}-${sanitizedName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.doc', '.docx', '.txt', '.jpg', '.jpeg', '.png'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Allowed: PDF, DOC, DOCX, TXT, JPG, PNG'));
    }
  }
});

/**
 * @route   POST /api/notes/upload
 * @desc    Upload a note to share with community
 * @access  Private
 */
router.post('/upload', authenticate, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    const { title, description, category, tags } = req.body;

    if (!title || !category) {
      // Clean up uploaded file
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ 
        success: false, 
        error: 'Title and category are required' 
      });
    }

    const ext = path.extname(req.file.originalname).toLowerCase().substring(1);

    const sharedNote = new SharedNote({
      title: title.trim(),
      description: description?.trim() || '',
      category,
      tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map(t => t.trim())) : [],
      filePath: req.file.path,
      fileName: req.file.originalname,
      fileType: ext,
      fileSize: req.file.size,
      uploadedBy: req.user.userId,
      uploaderName: req.user.name || 'Anonymous'
    });

    await sharedNote.save();

    res.json({
      success: true,
      message: 'Note uploaded successfully',
      data: sharedNote
    });

  } catch (error) {
    console.error('Note upload error:', error);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ 
      success: false, 
      error: error.message || 'Failed to upload note' 
    });
  }
});

/**
 * @route   GET /api/notes
 * @desc    Get all shared notes with filtering
 * @access  Public
 */
router.get('/', async (req, res) => {
  try {
    const { category, search, uploadedBy, sortBy = 'recent' } = req.query;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    let query = { isApproved: true };

    // Filter by category
    if (category && category !== 'All') {
      query.category = category;
    }

    // Filter by uploader
    if (uploadedBy) {
      query.uploadedBy = uploadedBy;
    }

    // Search in title, description, tags
    if (search) {
      query.$text = { $search: search };
    }

    // Sorting
    let sort = {};
    switch (sortBy) {
      case 'popular':
        sort = { downloads: -1, views: -1 };
        break;
      case 'top-rated':
        sort = { averageRating: -1, totalRatings: -1 };
        break;
      case 'oldest':
        sort = { createdAt: 1 };
        break;
      case 'recent':
      default:
        sort = { createdAt: -1 };
    }

    const [notes, total] = await Promise.all([
      SharedNote.find(query)
        .select('-filePath -ratings') // Don't expose file path and ratings array in list
        .populate('uploadedBy', 'name avatar')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      SharedNote.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        notes,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalNotes: total,
          hasMore: skip + notes.length < total
        }
      }
    });

  } catch (error) {
    console.error('Error fetching notes:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch notes' 
    });
  }
});

/**
 * @route   GET /api/notes/categories
 * @desc    Get note counts by category
 * @access  Public
 */
router.get('/categories', async (req, res) => {
  try {
    const categoryCounts = await SharedNote.aggregate([
      { $match: { isApproved: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.json({
      success: true,
      data: categoryCounts.map(c => ({ category: c._id, count: c.count }))
    });

  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch categories' });
  }
});

/**
 * @route   GET /api/notes/:id
 * @desc    Get single note details and increment views
 * @access  Public
 */
router.get('/:id', async (req, res) => {
  try {
    const note = await SharedNote.findById(req.params.id)
      .populate('uploadedBy', 'name avatar email');

    if (!note) {
      return res.status(404).json({ success: false, error: 'Note not found' });
    }

    // Increment views
    note.views += 1;
    await note.save();

    res.json({
      success: true,
      data: note
    });

  } catch (error) {
    console.error('Error fetching note:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch note' });
  }
});

/**
 * @route   GET /api/notes/:id/download
 * @desc    Download note file and increment download count
 * @access  Public
 */
router.get('/:id/download', async (req, res) => {
  try {
    const note = await SharedNote.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ success: false, error: 'Note not found' });
    }

    if (!fs.existsSync(note.filePath)) {
      return res.status(404).json({ success: false, error: 'File not found on server' });
    }

    // Increment downloads
    note.downloads += 1;
    await note.save();

    res.download(note.filePath, note.fileName);

  } catch (error) {
    console.error('Error downloading note:', error);
    res.status(500).json({ success: false, error: 'Failed to download note' });
  }
});

/**
 * @route   DELETE /api/notes/:id
 * @desc    Delete own note
 * @access  Private
 */
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const note = await SharedNote.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ success: false, error: 'Note not found' });
    }

    // Check if user owns the note
    if (note.uploadedBy.toString() !== req.user.userId) {
      return res.status(403).json({ 
        success: false, 
        error: 'Not authorized to delete this note' 
      });
    }

    // Delete file from filesystem
    if (fs.existsSync(note.filePath)) {
      fs.unlinkSync(note.filePath);
    }

    await SharedNote.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Note deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting note:', error);
    res.status(500).json({ success: false, error: 'Failed to delete note' });
  }
});

/**
 * @route   GET /api/notes/user/my-notes
 * @desc    Get current user's uploaded notes
 * @access  Private
 */
router.get('/user/my-notes', authenticate, async (req, res) => {
  try {
    const notes = await SharedNote.find({ uploadedBy: req.user.userId })
      .sort({ createdAt: -1 })
      .select('-filePath');

    const stats = {
      totalNotes: notes.length,
      totalDownloads: notes.reduce((sum, note) => sum + note.downloads, 0),
      totalViews: notes.reduce((sum, note) => sum + note.views, 0)
    };

    res.json({
      success: true,
      data: { notes, stats }
    });

  } catch (error) {
    console.error('Error fetching user notes:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch your notes' });
  }
});

/**
 * @route   POST /api/notes/:id/rate
 * @desc    Rate a note (1-5 stars)
 * @access  Private
 */
router.post('/:id/rate', authenticate, async (req, res) => {
  try {
    const { rating } = req.body;
    const noteId = req.params.id;
    const userId = req.user.userId;

    // Validate rating
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ 
        success: false, 
        error: 'Rating must be between 1 and 5' 
      });
    }

    const note = await SharedNote.findById(noteId);
    if (!note) {
      return res.status(404).json({ success: false, error: 'Note not found' });
    }

    // Check if user has already rated
    const existingRatingIndex = note.ratings.findIndex(
      r => r.userId.toString() === userId
    );

    if (existingRatingIndex !== -1) {
      // Update existing rating
      note.ratings[existingRatingIndex].rating = rating;
    } else {
      // Add new rating
      note.ratings.push({ userId, rating });
    }

    // Recalculate average
    note.calculateAverageRating();
    await note.save();

    res.json({
      success: true,
      message: existingRatingIndex !== -1 ? 'Rating updated' : 'Rating added',
      data: {
        averageRating: note.averageRating,
        totalRatings: note.totalRatings,
        userRating: rating
      }
    });

  } catch (error) {
    console.error('Error rating note:', error);
    res.status(500).json({ success: false, error: 'Failed to rate note' });
  }
});

/**
 * @route   GET /api/notes/:id/user-rating
 * @desc    Get current user's rating for a note
 * @access  Private
 */
router.get('/:id/user-rating', authenticate, async (req, res) => {
  try {
    const note = await SharedNote.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ success: false, error: 'Note not found' });
    }

    const userRating = note.ratings.find(
      r => r.userId.toString() === req.user.userId
    );

    res.json({
      success: true,
      data: {
        userRating: userRating ? userRating.rating : null,
        averageRating: note.averageRating,
        totalRatings: note.totalRatings
      }
    });

  } catch (error) {
    console.error('Error fetching user rating:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch rating' });
  }
});

/**
 * @route   GET /api/notes/top-rated
 * @desc    Get top rated notes
 * @access  Public
 */
router.get('/top-rated', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    
    const notes = await SharedNote.find({ 
      isApproved: true,
      totalRatings: { $gte: 1 } // At least 1 rating
    })
      .select('-filePath -ratings')
      .sort({ averageRating: -1, totalRatings: -1 })
      .limit(limit)
      .lean();

    res.json({
      success: true,
      data: notes
    });

  } catch (error) {
    console.error('Error fetching top rated notes:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch top rated notes' });
  }
});

export default router;
