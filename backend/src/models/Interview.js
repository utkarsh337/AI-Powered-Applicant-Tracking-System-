import mongoose from "mongoose";

const interviewSchema = new mongoose.Schema(
  {
    application: { type: mongoose.Schema.Types.ObjectId, ref: "Application", required: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    candidate: { type: mongoose.Schema.Types.ObjectId, ref: "Candidate", required: true },
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, default: 45, min: 15 },
    interviewType: {
      type: String,
      enum: ["Video", "Phone", "Onsite", "Technical"],
      default: "Video",
    },
    interviewerName: { type: String, required: true, trim: true },
    meetingLink: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Scheduled", "Completed", "Cancelled", "Rescheduled"],
      default: "Scheduled",
    },
    feedback: { type: String, default: "" },
    rating: { type: Number, min: 1, max: 5 },
    questions: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const Interview = mongoose.model("Interview", interviewSchema);
