import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = express.Router();

// Base resume folder path (root/resume/)
const RESUME_BASE_FOLDER = path.join(__dirname, '../../../resume');
const SINGLE_COL_FOLDER = path.join(RESUME_BASE_FOLDER, 'SINGLE COL/SINGLE COL');
const DOUBLE_COL_FOLDER = path.join(RESUME_BASE_FOLDER, 'DOUBLE COL/DOUBLE COL');

// Create the required directories if they don't exist
const ensureDirectoriesExist = () => {
    [SINGLE_COL_FOLDER, DOUBLE_COL_FOLDER].forEach(dir => {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
            console.log(`Created directory: ${dir}`);
        }
    });
};

// Ensure directories exist when the server starts
ensureDirectoriesExist();

/**
 * @route   GET /api/resume-templates
 * @desc    Get list of all resume templates from both single and double column folders
 * @access  Public
 */
router.get('/', (req, res) => {
    try {
        const templates = [];

        // Function to process template files from a directory
        const processTemplates = (dir, type) => {
            if (!fs.existsSync(dir)) {
                console.warn(`Directory not found: ${dir}`);
                return [];
            }

            try {
                const files = fs.readdirSync(dir);
                console.log(`Found ${files.length} files in ${dir}`);

                return files
                    .filter(file => {
                        const ext = path.extname(file).toLowerCase();
                        const isPdf = ext === '.pdf';
                        if (!isPdf) {
                            console.log(`Skipping non-PDF file: ${file}`);
                        }
                        return isPdf;
                    })
                    .map(file => {
                        const filePath = path.join(dir, file);
                        const stats = fs.statSync(filePath);

                        return {
                            id: `${type}_${file.replace(/[^a-zA-Z0-9]/g, '_')}`,
                            name: file,
                            type: type, // 'single' or 'double'
                            path: `/api/resume-templates/${type}/${encodeURIComponent(file)}`,
                            size: stats.size,
                            createdAt: stats.birthtime,
                            updatedAt: stats.mtime
                        };
                    });
            } catch (error) {
                console.error(`Error reading directory ${dir}:`, error);
                return [];
            }
        };

        // Process both single and double column templates
        const singleColTemplates = processTemplates(SINGLE_COL_FOLDER, 'single');
        const doubleColTemplates = processTemplates(DOUBLE_COL_FOLDER, 'double');

        // Combine all templates
        const allTemplates = [...singleColTemplates, ...doubleColTemplates];
        console.log(`Total templates found: ${allTemplates.length}`);

        res.json({
            success: true,
            count: allTemplates.length,
            data: allTemplates
        });

    } catch (error) {
        console.error('Error in /api/resume-templates:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch resume templates',
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

/**
 * @route   GET /api/resume-templates/:type/:filename
 * @desc    Get a specific resume template file (preview or download)
 * @access  Public
 * @query   download=true - Force download instead of inline preview
 */
router.get('/:type/:filename', (req, res) => {
    try {
        const { type, filename } = req.params;
        const { download } = req.query;

        // Validate type
        if (!['single', 'double'].includes(type)) {
            console.error(`Invalid template type: ${type}`);
            return res.status(400).json({
                success: false,
                message: 'Invalid template type. Must be "single" or "double"'
            });
        }

        // Prevent directory traversal
        if (filename.includes('..') || filename.includes('/')) {
            console.error(`Potential path traversal attempt: ${filename}`);
            return res.status(400).json({
                success: false,
                message: 'Invalid filename'
            });
        }

        const folderPath = type === 'single' ? SINGLE_COL_FOLDER : DOUBLE_COL_FOLDER;
        const filePath = path.join(folderPath, filename);

        console.log(`Attempting to serve file: ${filePath} (download: ${download})`);

        if (!fs.existsSync(filePath)) {
            console.error(`File not found: ${filePath}`);
            return res.status(404).json({
                success: false,
                message: 'Template not found',
                path: filePath,
                filesInDir: fs.existsSync(folderPath) ? fs.readdirSync(folderPath) : []
            });
        }

        // Set headers - inline for preview, attachment for download
        if (download === 'true') {
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        } else {
            res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
        }
        res.setHeader('Content-Type', 'application/pdf');

        // Send the file
        res.sendFile(filePath);

    } catch (error) {
        console.error('Error serving resume template:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch resume template',
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

export default router;
