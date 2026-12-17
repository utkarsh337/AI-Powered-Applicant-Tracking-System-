import { Application } from "../models/Application.js";
import { Candidate } from "../models/Candidate.js";
import { Interview } from "../models/Interview.js";
import { Job } from "../models/Job.js";

export async function getDashboardStats(_req, res, next) {
  try {
    const [
      openJobs,
      totalJobs,
      totalCandidates,
      totalApplications,
      upcomingInterviews,
      stageAgg,
      topApplications,
    ] = await Promise.all([
      Job.countDocuments({ status: "open" }),
      Job.countDocuments(),
      Candidate.countDocuments(),
      Application.countDocuments(),
      Interview.countDocuments({ status: "Scheduled", scheduledAt: { $gte: new Date() } }),
      Application.aggregate([
        { $group: { _id: "$stage", count: { $sum: 1 } } },
      ]),
      Application.find()
        .populate("job", "title department")
        .populate("candidate", "name email skills experienceYears")
        .sort({ aiScore: -1 })
        .limit(5),
    ]);

    const pipeline = stageAgg.reduce((acc, row) => {
      acc[row._id] = row.count;
      return acc;
    }, {});

    res.json({
      metrics: {
        openJobs,
        totalJobs,
        totalCandidates,
        totalApplications,
        upcomingInterviews,
      },
      pipeline,
      topApplications,
    });
  } catch (err) {
    next(err);
  }
}
