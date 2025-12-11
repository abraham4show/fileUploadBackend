const express = require("express");
const multer = require("multer");
const cloudinary = require("../config/cloudinary");
const Upload = require("../models/Upload");
const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB for videos
});

// Helper to make upload_stream return a Promise
const uploadToCloudinary = (fileBuffer, mimeType) => {
  const resourceType = mimeType.startsWith("video/") ? "video" : "image";

  return new Promise((resolve, reject) => {
    const uploadOptions = {
      resource_type: resourceType,
      folder: "weddingdrop",
    };

    // Only add chunk_size for videos
    if (resourceType === "video") {
      uploadOptions.chunk_size = 6000000; // 6MB chunks for video
    }

    const stream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    stream.end(fileBuffer);
  });
};

// Upload Route
router.post("/", upload.array("files"), async (req, res) => {
  try {
    const uploaderName = req.body.name || "Anonymous";
    const uploadedFiles = [];

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "No files uploaded" });
    }

    for (const file of req.files) {
      // ✅ USE THE HELPER FUNCTION
      const result = await uploadToCloudinary(file.buffer, file.mimetype);

      const newUpload = new Upload({
        url: result.secure_url,
        publicId: result.public_id, // ✅ Store public_id for easy deletion
        uploaderName,
        fileType: result.resource_type,
        originalName: file.originalname, // ✅ Keep original filename
      });

      await newUpload.save();
      uploadedFiles.push(newUpload);
    }

    res.status(200).json({
      message: "Upload successful",
      data: uploadedFiles,
    });
  } catch (err) {
    console.error("Upload error:", err);
    // Send specific error messages for common issues
    if (err.message && err.message.includes("File size too large")) {
      return res.status(400).json({
        error:
          "File too large. Maximum size: 10MB for images, 100MB for videos",
      });
    }
    res.status(500).json({
      error: "Upload failed",
      details: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

// Get all uploads
router.get("/", async (req, res) => {
  try {
    const uploads = await Upload.find().sort({ createdAt: -1 });
    res.json(uploads);
  } catch (err) {
    console.error("Fetch error:", err);
    res.status(500).json({ error: "Failed to fetch uploads" });
  }
});

// Delete an upload
router.delete("/:id", async (req, res) => {
  try {
    const upload = await Upload.findById(req.params.id);
    if (!upload) {
      return res.status(404).json({ error: "File not found" });
    }

    // ✅ Use stored publicId instead of parsing URL
    if (upload.publicId) {
      await cloudinary.uploader.destroy(upload.publicId, {
        resource_type: upload.fileType,
      });
    }

    await upload.deleteOne();
    res.json({ message: "File deleted successfully" });
  } catch (err) {
    console.error("Delete error:", err);
    res.status(500).json({
      error: "Failed to delete file",
      details: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
});

module.exports = router;
