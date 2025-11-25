const mongoose = require("mongoose");

const academySchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  location: String,
  // courses list is intentionally NOT exposed in API responses
  courses: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      select: false,
    },
  ],
});

module.exports = mongoose.model("Academy", academySchema);
