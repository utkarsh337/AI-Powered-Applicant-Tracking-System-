import { Application } from "../models/Application.js";
import { Interview } from "../models/Interview.js";
import { generateQuestionsWithAI } from "../services/aiClient.js";

export async function listInterviews(req, res, next) {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const interviews = await Interview.find(filter)
      .populate("job", "title department")
      .populate("candidate", "name email skills")
      .sort({ scheduledAt: 1 });
    res.json({ interviews });
  } catch (err) {
    next(err);
  }
}

export async function scheduleInterview(req, res, next) {
  try {
    const {
      applicationId,
      scheduledAt,
      durationMinutes,
      interviewType,
      interviewerName,
      meetingLink,
      generateQuestions = true,
    } = req.body;

    if (!applicationId || !scheduledAt || !interviewerName) {
      return res.status(400).json({
        message: "applicationId, scheduledAt, and interviewerName are required.",
      });
    }

    const application = await Application.findById(applicationId)
      .populate("job")
      .populate("candidate");
    if (!application) {
      return res.status(404).json({ message: "Application not found." });
    }

    let questions = [];
    if (generateQuestions) {
      const generated = await generateQuestionsWithAI(application.job, application.candidate, 5);
      questions = generated.questions || [];
    }

    const interview = await Interview.create({
      application: application._id,
      job: application.job._id,
      candidate: application.candidate._id,
      scheduledAt: new Date(scheduledAt),
      durationMinutes: Number(durationMinutes) || 45,
      interviewType: interviewType || "Video",
      interviewerName,
      meetingLink: meetingLink || "",
      questions,
    });

    if (application.stage === "Applied" || application.stage === "Screening" || application.stage === "Shortlisted") {
      application.stage = "Interview";
      application.history.push({
        stage: "Interview",
        note: `Interview scheduled with ${interviewerName}`,
      });
      await application.save();
    }

    const populated = await interview.populate([
      { path: "job", select: "title department" },
      { path: "candidate", select: "name email" },
    ]);

    res.status(201).json({ interview: populated });
  } catch (err) {
    next(err);
  }
}

export async function updateInterview(req, res, next) {
  try {
    const interview = await Interview.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate("job", "title department")
      .populate("candidate", "name email");

    if (!interview) return res.status(404).json({ message: "Interview not found." });
    res.json({ interview });
  } catch (err) {
    next(err);
  }
}

export async function deleteInterview(req, res, next) {
  try {
    const interview = await Interview.findByIdAndDelete(req.params.id);
    if (!interview) return res.status(404).json({ message: "Interview not found." });
    res.json({ message: "Interview cancelled and removed." });
  } catch (err) {
    next(err);
  }
}
