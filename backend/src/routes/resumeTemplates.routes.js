import express from 'express';
import ResumeTemplate from '../models/ResumeTemplate.js';

const router = express.Router();

/**
 * @route   GET /api/resume-templates
 * @desc    Get list of all resume templates from MongoDB
 * @access  Public
 */
router.get('/', async (req, res) => {
    try {
        const { type, search, sort = '-uploadedAt', page = 1, limit = 100 } = req.query;

        // Build query
        const query = {};
        if (type && ['single', 'double'].includes(type)) {
            query.type = type;
        }
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { originalName: { $regex: search, $options: 'i' } },
            ];
        }

        // Pagination
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // Fetch templates
        const templates = await ResumeTemplate
            .find(query)
            .sort(sort)
            .skip(skip)
            .limit(parseInt(limit))
            .select('-__v')
            .lean();

        // Count total
        const total = await ResumeTemplate.countDocuments(query);

        console.log(`Found ${templates.length} resume templates (total: ${total})`);

        res.json({
            success: true,
            count: templates.length,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
            data: templates
        });

    } catch (error) {
        console.error('Error fetching resume templates:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch resume templates',
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

/**
 * @route   GET /api/resume-templates/:id
 * @desc    Get a specific resume template by ID or redirect to Cloudinary URL
 * @access  Public
 */
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { download } = req.query;

        // Find template
        const template = await ResumeTemplate.findById(id);

        if (!template) {
            return res.status(404).json({
                success: false,
                message: 'Template not found'
            });
        }

        // Increment download count
        if (download === 'true') {
            template.downloads += 1;
            await template.save();
        }

        // Redirect to Cloudinary URL
        res.redirect(template.cloudinaryUrl);

    } catch (error) {
        console.error('Error fetching resume template:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch resume template',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/resume-templates/increment-download/:id
 * @desc    Increment download count for a template
 * @access  Public
 */
router.post('/increment-download/:id', async (req, res) => {
    try {
        const template = await ResumeTemplate.findByIdAndUpdate(
            req.params.id,
            { $inc: { downloads: 1 } },
            { new: true }
        );

        if (!template) {
            return res.status(404).json({
                success: false,
                message: 'Template not found'
            });
        }

        res.json({
            success: true,
            downloads: template.downloads
        });

    } catch (error) {
        console.error('Error incrementing download:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update download count',
            error: error.message
        });
    }
});

export default router;
