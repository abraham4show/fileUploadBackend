const mongoose = require("mongoose");

const UploadSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: String,
    uploaderName: { type: String, default: "Anonymous" },
    fileType: { type: String, required: true },
  },
  { timestamps: true }
); // <-- adds createdAt & updatedAt automatically

module.exports = mongoose.model("Upload", UploadSchema);
