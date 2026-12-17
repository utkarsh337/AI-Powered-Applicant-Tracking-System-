import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true, default: "Engineering" },
    location: { type: String, default: "Remote" },
    employmentType: {
      type: String,
      enum: ["Full-time", "Part-time", "Contract", "Internship"],
      default: "Full-time",
    },
    description: { type: String, required: true },
    requiredSkills: { type: [String], default: [] },
    minExperienceYears: { type: Number, default: 0, min: 0 },
    salaryRange: { type: String, default: "" },
    status: {
      type: String,
      enum: ["open", "paused", "closed"],
      default: "open",
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export const Job = mongoose.model("Job", jobSchema);
