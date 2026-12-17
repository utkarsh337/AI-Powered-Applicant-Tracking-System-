import { useEffect, useState } from "react";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import apiClient from "../api/client";

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [rankingResult, setRankingResult] = useState(null);
  const [loadingRank, setLoadingRank] = useState(false);
  const [form, setForm] = useState({
    title: "",
    department: "Engineering",
    location: "Remote",
    requiredSkills: "",
    minExperienceYears: 2,
    description: "",
  });

  const loadJobs = async () => {
    const { data } = await apiClient.get("/jobs");
    setJobs(data.jobs || []);
  };

  useEffect(() => {
    loadJobs().catch(() => {});
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    await apiClient.post("/jobs", {
      ...form,
      requiredSkills: form.requiredSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setForm({ title: "", department: "Engineering", location: "Remote", requiredSkills: "", minExperienceYears: 2, description: "" });
    loadJobs();
  };

  const handleRank = async (jobId) => {
    setLoadingRank(true);
    try {
      const { data } = await apiClient.post(`/jobs/${jobId}/rank`);
      setRankingResult(data);
    } finally {
      setLoadingRank(false);
    }
  };

  const handleDelete = async (jobId) => {
    await apiClient.delete(`/jobs/${jobId}`);
    loadJobs();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Job Requisitions & AI Ranking</h2>
        <p className="text-sm text-slate-500">Create openings and rank candidates using NLP & OpenAI semantic scoring</p>
      </div>

      <form onSubmit={handleCreate} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <h3 className="font-semibold text-slate-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-indigo-600" /> Post New Job
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <input
            required
            placeholder="Job Title (e.g. Senior Backend Engineer)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            placeholder="Department"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            placeholder="Required Skills (comma-separated)"
            value={form.requiredSkills}
            onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="number"
            min={0}
            placeholder="Min Years Experience"
            value={form.minExperienceYears}
            onChange={(e) => setForm({ ...form, minExperienceYears: Number(e.target.value) })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        <textarea
          required
          rows={3}
          placeholder="Job description, responsibilities, and qualifications..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium"
        >
          Create Job
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          {jobs.map((job) => (
            <div key={job._id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-slate-900">{job.title}</h4>
                  <p className="text-xs text-slate-500">
                    {job.department} • {job.location} • {job.minExperienceYears}+ yrs
                  </p>
                </div>
                <button onClick={() => handleDelete(job._id)} className="text-slate-400 hover:text-red-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-slate-600 line-clamp-2">{job.description}</p>
              <div className="flex flex-wrap gap-1.5">
                {(job.requiredSkills || []).map((skill) => (
                  <span key={skill} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-xs">
                    {skill}
                  </span>
                ))}
              </div>
              <button
                onClick={() => handleRank(job._id)}
                disabled={loadingRank}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-xs font-medium"
              >
                <Sparkles className="w-3.5 h-3.5" /> Rank Candidates with AI
              </button>
            </div>
          ))}
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-900 mb-3">AI Candidate Ranking</h3>
          {!rankingResult ? (
            <p className="text-sm text-slate-500">Select a job and click "Rank Candidates with AI" to compare talent fit.</p>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Job: <span className="font-medium text-slate-800">{rankingResult.job_title}</span> ({rankingResult.total_candidates} candidates evaluated)
              </p>
              {rankingResult.ranked_candidates.map((item, idx) => (
                <div key={item.candidate_id || idx} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm text-slate-900">
                      #{idx + 1} {item.candidate_name}
                    </span>
                    <span className="px-2.5 py-0.5 bg-indigo-600 text-white rounded-full text-xs font-semibold">
                      {item.overall_score}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{item.rationale}</p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {item.matched_skills.map((s) => (
                      <span key={s} className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[11px]">
                        +{s}
                      </span>
                    ))}
                    {item.missing_skills.map((s) => (
                      <span key={s} className="px-1.5 py-0.5 bg-rose-100 text-rose-700 rounded text-[11px]">
                        -{s}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
