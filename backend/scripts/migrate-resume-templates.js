/**
 * Migration script to upload resume template PDFs to Cloudinary
 * Run once to migrate from filesystem to cloud storage
 * 
 * Usage: node scripts/migrate-resume-templates.js
 */

import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Resume Template Schema
const resumeTemplateSchema = new mongoose.Schema({
  name: { type: String, required: true },
  originalName: { type: String, required: true },
  type: { type: String, enum: ['single', 'double'], required: true },
  cloudinaryUrl: { type: String, required: true },
  cloudinaryPublicId: { type: String, required: true },
  thumbnailUrl: String,
  fileSize: Number,
  uploadedAt: { type: Date, default: Date.now },
});

const ResumeTemplate = mongoose.model('ResumeTemplate', resumeTemplateSchema);

// Resume folders
const RESUME_BASE = path.join(__dirname, '../../resume');
const folders = [
  { path: path.join(RESUME_BASE, 'SINGLE COL/SINGLE COL'), type: 'single' },
  { path: path.join(RESUME_BASE, 'DOUBLE COL/DOUBLE COL'), type: 'double' },
];

/**
 * Upload a single PDF to Cloudinary
 */
async function uploadToCloudinary(filePath, fileName, type) {
  try {
    console.log(`Uploading ${fileName}...`);
    
    const result = await cloudinary.uploader.upload(filePath, {
      folder: `resume-templates/${type}`,
      resource_type: 'raw', // For PDF files
      public_id: path.parse(fileName).name, // Use filename without extension
      overwrite: false, // Don't overwrite existing files
    });

    console.log(`✅ Uploaded ${fileName} to Cloudinary`);
    return result;
  } catch (error) {
    console.error(`❌ Failed to upload ${fileName}:`, error.message);
    throw error;
  }
}

/**
 * Save template metadata to MongoDB
 */
async function saveTemplateToDb(cloudinaryResult, originalName, type) {
  const template = new ResumeTemplate({
    name: path.parse(originalName).name,
    originalName: originalName,
    type: type,
    cloudinaryUrl: cloudinaryResult.secure_url,
    cloudinaryPublicId: cloudinaryResult.public_id,
    fileSize: cloudinaryResult.bytes,
  });

  await template.save();
  console.log(`✅ Saved ${originalName} to database`);
  return template;
}

/**
 * Main migration function
 */
async function migrateTemplates() {
  try {
    console.log('🚀 Starting resume template migration...\n');

    // Connect to MongoDB
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    let totalUploaded = 0;
    let totalSkipped = 0;
    let totalErrors = 0;

    for (const folder of folders) {
      console.log(`\n📁 Processing ${folder.type.toUpperCase()} column templates from ${folder.path}...\n`);

      if (!fs.existsSync(folder.path)) {
        console.log(`⚠️  Folder not found: ${folder.path}`);
        continue;
      }

      const files = fs.readdirSync(folder.path);
      const pdfFiles = files.filter(file => path.extname(file).toLowerCase() === '.pdf');

      console.log(`Found ${pdfFiles.length} PDF files\n`);

      for (const file of pdfFiles) {
        try {
          // Check if already exists in database
          const existing = await ResumeTemplate.findOne({ 
            originalName: file,
            type: folder.type 
          });

          if (existing) {
            console.log(`⏭️  Skipping ${file} (already exists in database)`);
            totalSkipped++;
            continue;
          }

          // Upload to Cloudinary
          const filePath = path.join(folder.path, file);
          const cloudinaryResult = await uploadToCloudinary(filePath, file, folder.type);

          // Save to database
          await saveTemplateToDb(cloudinaryResult, file, folder.type);

          totalUploaded++;
        } catch (error) {
          console.error(`❌ Error processing ${file}:`, error.message);
          totalErrors++;
        }
      }
    }

    // Summary
    console.log('\n' + '='.repeat(50));
    console.log('📊 MIGRATION SUMMARY');
    console.log('='.repeat(50));
    console.log(`✅ Successfully uploaded: ${totalUploaded}`);
    console.log(`⏭️  Skipped (already exists): ${totalSkipped}`);
    console.log(`❌ Errors: ${totalErrors}`);
    console.log('='.repeat(50) + '\n');

    if (totalUploaded > 0) {
      console.log('🎉 Migration completed successfully!');
      console.log('You can now update the resume templates API to fetch from database.\n');
    }

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run migration
migrateTemplates();
