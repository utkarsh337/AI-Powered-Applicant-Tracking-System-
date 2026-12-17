import { useEffect, useState } from "react";
import { Briefcase, Calendar, CheckCircle2, FileText, Users } from "lucide-react";
import apiClient from "../api/client";

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([apiClient.get("/dashboard/stats"), apiClient.get("/health")])
      .then(([statsRes, healthRes]) => {
        setStats(statsRes.data);
        setHealth(healthRes.data);
      })
      .catch(() => setError("Unable to load dashboard metrics. Ensure backend & MongoDB are running."));
  }, []);

  const cards = [
    { label: "Open Jobs", value: stats?.metrics?.openJobs ?? 0, icon: Briefcase, color: "text-indigo-600 bg-indigo-50" },
    { label: "Candidates", value: stats?.metrics?.totalCandidates ?? 0, icon: Users, color: "text-emerald-600 bg-emerald-50" },
    { label: "Applications", value: stats?.metrics?.totalApplications ?? 0, icon: FileText, color: "text-amber-600 bg-amber-50" },
    { label: "Upcoming Interviews", value: stats?.metrics?.upcomingInterviews ?? 0, icon: Calendar, color: "text-purple-600 bg-purple-50" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Recruitment Dashboard</h2>
          <p className="text-sm text-slate-500">Real-time ATS pipeline overview and AI matching highlights</p>
        </div>

        {health && (
          <div className="flex items-center gap-3 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs">
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <CheckCircle2 className={`w-4 h-4 ${health.database === "connected" ? "text-emerald-500" : "text-red-500"}`} />
              DB: {health.database}
            </span>
            <span className="text-slate-300">|</span>
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <CheckCircle2 className={`w-4 h-4 ${health.aiService?.reachable ? "text-emerald-500" : "text-amber-500"}`} />
              AI Engine: {health.aiService?.reachable ? "online" : "fallback"}
            </span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
            </div>
            <div className={`p-3 rounded-xl ${color}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Pipeline Distribution</h3>
          <div className="space-y-3">
            {["Applied", "Screening", "Shortlisted", "Interview", "Offer", "Hired", "Rejected"].map((stage) => {
              const count = stats?.pipeline?.[stage] ?? 0;
              return (
                <div key={stage} className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">{stage}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 font-medium text-xs">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-4">Top AI-Matched Applications</h3>
          {!stats?.topApplications?.length ? (
            <p className="text-sm text-slate-500">No scored applications yet. Create a job and apply candidates to view AI rankings.</p>
          ) : (
            <div className="space-y-3">
              {stats.topApplications.map((app) => (
                <div key={app._id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm text-slate-900">{app.candidate?.name}</p>
                    <p className="text-xs text-slate-500">{app.job?.title} • {app.stage}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-700 font-semibold text-xs">
                    {app.aiScore}% Match
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
