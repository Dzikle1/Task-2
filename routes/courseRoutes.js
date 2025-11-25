const express = require("express");
const Course = require("../models/Course");
const Academy = require("../models/Academy");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// PUBLIC: GET /courses - list all courses
router.get("/", async (req, res) => {
  try {
    const courses = await Course.find()
      .populate({ path: "academy", select: "-courses" })
      .exec();

    return res.json(courses);
  } catch (err) {
    console.error("Get courses error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// PUBLIC: GET /courses/:id - get single course
router.get("/:id", async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate({ path: "academy", select: "-courses" })
      .exec();

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    return res.json(course);
  } catch (err) {
    console.error("Get course error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// PROTECTED: POST /courses - create course
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { title, description, level, durationHours, academyId } = req.body;

    if (!title || !academyId) {
      return res.status(400).json({ message: "Title and academyId are required" });
    }

    const academy = await Academy.findById(academyId);
    if (!academy) {
      return res.status(400).json({ message: "Academy not found" });
    }

    const course = await Course.create({
      title,
      description,
      level,
      durationHours,
      academy: academy._id,
    });

    // optional: keep relation in academy.courses
    academy.courses.push(course._id);
    await academy.save();

    const populated = await Course.findById(course._id)
      .populate({ path: "academy", select: "-courses" })
      .exec();

    return res.status(201).json(populated);
  } catch (err) {
    console.error("Create course error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// PROTECTED: PUT /courses/:id - update course
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const { title, description, level, durationHours, academyId } = req.body;

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (level !== undefined) updateData.level = level;
    if (durationHours !== undefined) updateData.durationHours = durationHours;

    if (academyId) {
      const academy = await Academy.findById(academyId);
      if (!academy) {
        return res.status(400).json({ message: "Academy not found" });
      }
      updateData.academy = academy._id;
    }

    const course = await Course.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).populate({ path: "academy", select: "-courses" });

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    return res.json(course);
  } catch (err) {
    console.error("Update course error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// PROTECTED: DELETE /courses/:id - delete course
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const course = await Course.findByIdAndDelete(req.params.id);

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    // Optional: remove from academy.courses as well
    await Academy.updateOne(
      { _id: course.academy },
      { $pull: { courses: course._id } }
    );

    return res.json({ message: "Course deleted successfully" });
  } catch (err) {
    console.error("Delete course error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
