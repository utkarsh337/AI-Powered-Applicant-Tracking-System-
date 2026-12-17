import { useEffect, useState } from "react";
import { Upload, UserPlus } from "lucide-react";
import apiClient from "../api/client";

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState([]);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [manual, setManual] = useState({ name: "", email: "", skills: "", experienceYears: 2, summary: "" });

  const loadCandidates = async () => {
    const { data } = await apiClient.get("/candidates");
    setCandidates(data.candidates || []);
  };

  useEffect(() => {
    loadCandidates().catch(() => {});
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setStatusMsg("");
    try {
      const formData = new FormData();
      formData.append("resume", file);
      const { data } = await apiClient.post("/candidates/upload-resume", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setStatusMsg(`Parsed resume for ${data.candidate.name} (${data.candidate.skills?.length || 0} skills extracted).`);
      setFile(null);
      loadCandidates();
    } catch (err) {
      setStatusMsg(err.response?.data?.message || "Resume upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleManualCreate = async (e) => {
    e.preventDefault();
    await apiClient.post("/candidates", {
      ...manual,
      skills: manual.skills.split(",").map((s) => s.trim()).filter(Boolean),
    });
    setManual({ name: "", email: "", skills: "", experienceYears: 2, summary: "" });
    loadCandidates();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Candidates & AI Resume Parsing</h2>
        <p className="text-sm text-slate-500">Upload PDF, DOCX, or TXT resumes to automatically extract skills and experience</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleUpload} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <Upload className="w-4 h-4 text-indigo-600" /> Upload & Parse Resume
          </h3>
          <input
            type="file"
            accept=".pdf,.docx,.txt"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-medium hover:file:bg-indigo-100"
          />
          <button
            type="submit"
            disabled={!file || uploading}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50"
          >
            {uploading ? "Parsing Resume..." : "Upload & Extract with AI"}
          </button>
          {statusMsg && <p className="text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-lg">{statusMsg}</p>}
        </form>

        <form onSubmit={handleManualCreate} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-indigo-600" /> Add Candidate Manually
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Full Name"
              value={manual.name}
              onChange={(e) => setManual({ ...manual, name: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              required
              type="email"
              placeholder="Email"
              value={manual.email}
              onChange={(e) => setManual({ ...manual, email: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              placeholder="Skills (comma-separated)"
              value={manual.skills}
              onChange={(e) => setManual({ ...manual, skills: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              type="number"
              min={0}
              placeholder="Years Experience"
              value={manual.experienceYears}
              onChange={(e) => setManual({ ...manual, experienceYears: Number(e.target.value) })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium">
            Save Candidate
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {candidates.map((cand) => (
          <div key={cand._id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2.5">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-semibold text-slate-900">{cand.name}</h4>
                <p className="text-xs text-slate-500">{cand.email}</p>
              </div>
              <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-xs font-medium">
                {cand.experienceYears} yrs
              </span>
            </div>
            {cand.summary && <p className="text-xs text-slate-600 line-clamp-2">{cand.summary}</p>}
            <div className="flex flex-wrap gap-1">
              {(cand.skills || []).slice(0, 8).map((skill) => (
                <span key={skill} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[11px]">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
