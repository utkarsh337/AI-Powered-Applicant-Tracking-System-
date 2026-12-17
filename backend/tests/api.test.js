import assert from "node:assert/strict";
import test from "node:test";
import request from "supertest";

process.env.NODE_ENV = "test";
const { default: app } = await import("../src/app.js");
const { localFallbackMatch } = await import("../src/services/aiClient.js");

test("GET / returns API metadata", async () => {
  const res = await request(app).get("/");
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.name, "AI-Powered Applicant Tracking System (ATS) API");
});

test("GET /api/health returns service status", async () => {
  const res = await request(app).get("/api/health");
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.status, "ok");
  assert.equal(res.body.service, "ats-backend");
});

test("GET /api/jobs rejects unauthenticated requests with 401", async () => {
  const res = await request(app).get("/api/jobs");
  assert.equal(res.statusCode, 401);
  assert.match(res.body.message, /Authentication required/i);
});

test("GET /api/unknown-route returns 404", async () => {
  const res = await request(app).get("/api/unknown-route");
  assert.equal(res.statusCode, 404);
});

test("localFallbackMatch computes deterministic score and matched/missing skills", () => {
  const result = localFallbackMatch(
    {
      _id: "c1",
      name: "Alice",
      skills: ["React", "Node.js", "MongoDB"],
      experienceYears: 4,
    },
    {
      _id: "j1",
      title: "Full Stack Engineer",
      requiredSkills: ["React", "Node.js", "MongoDB", "Docker"],
      minExperienceYears: 4,
    }
  );

  assert.equal(result.skill_score, 75);
  assert.equal(result.experience_score, 100);
  assert.deepEqual(result.matched_skills, ["react", "node.js", "mongodb"]);
  assert.deepEqual(result.missing_skills, ["docker"]);
  assert.ok(result.overall_score > 80);
});
