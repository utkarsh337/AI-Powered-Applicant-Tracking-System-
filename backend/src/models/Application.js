import mongoose from "mongoose";

export const APPLICATION_STAGES = [
  "Applied",
  "Screening",
  "Shortlisted",
  "Interview",
  "Offer",
  "Hired",
  "Rejected",
];

const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    candidate: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate", required: true },
    stage: {
      type: String,
      enum: APPLICATION_STAGES,
      default: "Applied",
    },
    aiScore: { type: Number, default: 0, min: 0, max: 100 },
    skillScore: { type: Number, default: 0, min: 0, max: 100 },
    semanticScore: { type: Number, default: 0, min: 0, max: 100 },
    experienceScore: { type: Number, default: 0, min: 0, max: 100 },
    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    aiRationale: { type: String, default: "" },
    notes: { type: String, default: "" },
    history: [
      {
        stage: String,
        changedAt: { type: Date, default: Date.now },
        note: String,
      },
    ],
  },
  { timestamps: true }
);

applicationSchema.index({ job: 1, candidate: 1 }, { unique: true });

export const Application = mongoose.model("Application", applicationSchema);
