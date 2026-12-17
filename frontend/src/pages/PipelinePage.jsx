import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import apiClient from "../api/client";

const STAGES = ["Applied", "Screening", "Shortlisted", "Interview", "Offer", "Hired", "Rejected"];

export default function PipelinePage() {
  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [selection, setSelection] = useState({ jobId: "", candidateId: "" });

  const loadData = async () => {
    const [appRes, jobRes, candRes] = await Promise.all([
      apiClient.get("/applications"),
      apiClient.get("/jobs"),
      apiClient.get("/candidates"),
    ]);
    setApplications(appRes.data.applications || []);
    setJobs(jobRes.data.jobs || []);
    setCandidates(candRes.data.candidates || []);
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const handleApply = async (e) => {
    e.preventDefault();
    if (!selection.jobId || !selection.candidateId) return;
    await apiClient.post("/applications", selection);
    setSelection({ jobId: "", candidateId: "" });
    loadData();
  };

  const handleStageChange = async (appId, stage) => {
    await apiClient.patch(`/applications/${appId}/stage`, { stage });
    loadData();
  };

  const handleRescore = async (appId) => {
    await apiClient.post(`/applications/${appId}/rescore`);
    loadData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Application Tracking Pipeline</h2>
        <p className="text-sm text-slate-500">Match candidates to open roles and move applicants across hiring stages</p>
      </div>

      <form onSubmit={handleApply} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-3 items-center">
        <select
          required
          value={selection.jobId}
          onChange={(e) => setSelection({ ...selection, jobId: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm min-w-[220px]"
        >
          <option value="">Select Job Requisition...</option>
          {jobs.map((j) => (
            <option key={j._id} value={j._id}>{j.title}</option>
          ))}
        </select>

        <select
          required
          value={selection.candidateId}
          onChange={(e) => setSelection({ ...selection, candidateId: e.target.value })}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm min-w-[220px]"
        >
          <option value="">Select Candidate...</option>
          {candidates.map((c) => (
            <option key={c._id} value={c._id}>{c.name} ({c.email})</option>
          ))}
        </select>

        <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
          Create & AI Score Application
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Candidate</th>
              <th className="px-5 py-3">Job</th>
              <th className="px-5 py-3">AI Match</th>
              <th className="px-5 py-3">Stage</th>
              <th className="px-5 py-3">AI Rationale</th>
              <th className="px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {applications.map((app) => (
              <tr key={app._id}>
                <td className="px-5 py-3 font-medium text-slate-900">{app.candidate?.name}</td>
                <td className="px-5 py-3 text-slate-600">{app.job?.title}</td>
                <td className="px-5 py-3">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-semibold text-xs">
                    {app.aiScore}%
                  </span>
                </td>
                <td className="px-5 py-3">
                  <select
                    value={app.stage}
                    onChange={(e) => handleStageChange(app._id, e.target.value)}
                    className="px-2.5 py-1 border border-slate-300 rounded-md text-xs bg-white"
                  >
                    {STAGES.map((stage) => (
                      <option key={stage} value={stage}>{stage}</option>
                    ))}
                  </select>
                </td>
                <td className="px-5 py-3 text-xs text-slate-600 max-w-xs">{app.aiRationale}</td>
                <td className="px-5 py-3">
                  <button
                    onClick={() => handleRescore(app._id)}
                    className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Re-score
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
