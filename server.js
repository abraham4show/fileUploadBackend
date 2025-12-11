const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();
const uploadRoute = require("./routes/upload");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/upload", uploadRoute);

mongoose
  .connect(process.env.MONGO_URI || "mongodb://localhost:27017/weddingGallery")
  .then(() => {
    console.log("MongoDB Connected ✅");
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}✅`);
    });
  })
  .catch((err) => console.log(err));
