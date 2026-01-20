import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = express.Router();

// Resume templates folder path (root/resume/)
const RESUME_FOLDER = path.join(__dirname, '../../../resume');

/**
 * @route   GET /api/resume-templates
 * @desc    Get list of all resume templates from resume folder
 * @access  Public
 */
router.get('/', async (req, res) => {
  try {
    // Check if resume folder exists
    if (!fs.existsSync(RESUME_FOLDER)) {
      return res.json({
        success: true,
        data: []
      });
    }

    // Read all files from resume folder
    const files = fs.readdirSync(RESUME_FOLDER);
    
    // Filter only resume files (ignore README.md)
    const resumeFiles = files.filter(file => {
      const ext = path.extname(file).toLowerCase();
      return ['.pdf', '.docx', '.doc'].includes(ext);
    });

    // Get file details
    const templates = resumeFiles.map(fileName => {
      const filePath = path.join(RESUME_FOLDER, fileName);
      const stats = fs.statSync(filePath);
      const ext = path.extname(fileName).toLowerCase().substring(1);
      
      // Parse filename for metadata (e.g., "SDE_Fresher_Resume.docx")
      const nameWithoutExt = path.parse(fileName).name;
      const parts = nameWithoutExt.split('_');
      
      return {
        id: fileName.replace(/[^a-zA-Z0-9]/g, '_'), // Unique ID from filename
        fileName: fileName,
        title: nameWithoutExt.replace(/_/g, ' '), // Convert underscores to spaces
        fileType: ext,
        fileSize: stats.size,
        createdAt: stats.birthtime,
        // Try to extract role from filename (first part before underscore)
        role: parts[0] || 'General',
        // Try to extract experience level
        experienceLevel: nameWithoutExt.toLowerCase().includes('fresher') ? 'Fresher' :
                        nameWithoutExt.toLowerCase().includes('experienced') ? 'Experienced' : 'All Levels'
      };
    });

    res.json({
      success: true,
      data: templates
    });

  } catch (error) {
    console.error('Error fetching resume templates:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch resume templates'
    });
  }
});

/**
 * @route   GET /api/resume-templates/download/:filename
 * @desc    Download a resume template
 * @access  Public
 */
router.get('/download/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(RESUME_FOLDER, filename);

    // Security check: prevent path traversal
    if (!filePath.startsWith(RESUME_FOLDER)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        error: 'Resume template not found'
      });
    }

    // Send file for download
    res.download(filePath, filename);

  } catch (error) {
    console.error('Error downloading resume template:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to download resume template'
    });
  }
});

export default router;
