import { useEffect, useState } from "react";
import { CalendarPlus } from "lucide-react";
import apiClient from "../api/client";

export default function InterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [applications, setApplications] = useState([]);
  const [form, setForm] = useState({
    applicationId: "",
    scheduledAt: "",
    interviewType: "Video",
    interviewerName: "",
    meetingLink: "",
  });

  const loadData = async () => {
    const [intRes, appRes] = await Promise.all([
      apiClient.get("/interviews"),
      apiClient.get("/applications"),
    ]);
    setInterviews(intRes.data.interviews || []);
    setApplications(appRes.data.applications || []);
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const handleSchedule = async (e) => {
    e.preventDefault();
    await apiClient.post("/interviews", form);
    setForm({ applicationId: "", scheduledAt: "", interviewType: "Video", interviewerName: "", meetingLink: "" });
    loadData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Interview Scheduling</h2>
        <p className="text-sm text-slate-500">Schedule interviews and auto-generate AI technical & behavioral questions</p>
      </div>

      <form onSubmit={handleSchedule} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <h3 className="font-semibold text-slate-900 flex items-center gap-2">
          <CalendarPlus className="w-4 h-4 text-indigo-600" /> Schedule Interview
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select
            required
            value={form.applicationId}
            onChange={(e) => setForm({ ...form, applicationId: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Select Application...</option>
            {applications.map((a) => (
              <option key={a._id} value={a._id}>
                {a.candidate?.name} — {a.job?.title}
              </option>
            ))}
          </select>

          <input
            type="datetime-local"
            required
            value={form.scheduledAt}
            onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />

          <input
            required
            placeholder="Interviewer Name"
            value={form.interviewerName}
            onChange={(e) => setForm({ ...form, interviewerName: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />

          <select
            value={form.interviewType}
            onChange={(e) => setForm({ ...form, interviewType: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="Video">Video</option>
            <option value="Technical">Technical</option>
            <option value="Phone">Phone</option>
            <option value="Onsite">Onsite</option>
          </select>

          <input
            placeholder="Meeting Link (optional)"
            value={form.meetingLink}
            onChange={(e) => setForm({ ...form, meetingLink: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm md:col-span-2"
          />
        </div>
        <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
          Schedule & Generate AI Questions
        </button>
      </form>

      <div className="space-y-4">
        {interviews.map((item) => (
          <div key={item._id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-semibold text-slate-900">
                  {item.candidate?.name} — {item.job?.title}
                </h4>
                <p className="text-xs text-slate-500">
                  {new Date(item.scheduledAt).toLocaleString()} • {item.interviewType} • Interviewer: {item.interviewerName}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium">
                {item.status}
              </span>
            </div>

            {item.questions?.length > 0 && (
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                <p className="text-xs font-semibold text-slate-700 mb-1.5">AI-Generated Interview Questions</p>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-600">
                  {item.questions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
