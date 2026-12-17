import mongoose from "mongoose";

const candidateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: "" },
    skills: { type: [String], default: [] },
    experienceYears: { type: Number, default: 0, min: 0 },
    education: { type: [String], default: [] },
    summary: { type: String, default: "" },
    resumeText: { type: String, default: "" },
    resumeFileName: { type: String, default: "" },
    resumeFilePath: { type: String, default: "" },
    extractionMethod: { type: String, default: "manual" },
    source: { type: String, default: "Direct Upload" },
  },
  { timestamps: true }
);

export const Candidate = mongoose.model("Candidate", candidateSchema);
