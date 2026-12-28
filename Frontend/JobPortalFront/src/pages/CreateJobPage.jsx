import { useState } from "react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import { FaArrowRight, FaCheckCircle, FaMagic, FaSpinner } from "react-icons/fa";
import API_URL from "../api/config";
import apiClient from "../api/client";
import CompensationFields from "../components/CompensationFields";

export default function CreateJobPage() {
  const [step, setStep] = useState(1);
  const [job, setJob] = useState({
    title: "",
    description: "",
    location: "",
    type: "",
    workMode: "",
    compensationMinimum: null,
    compensationMaximum: null,
    compensationCurrency: null,
    compensationPeriod: null,
    responsibilities: [],
    requiredSkills: [],
    screeningQuestions: [],
  });

  const [inputField, setInputField] = useState("");
  const [roleTags, setRoleTags] = useState("");
  const [generatingDraft, setGeneratingDraft] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [generatedDraft, setGeneratedDraft] = useState(null);
  const navigate = useNavigate();
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user"));
  } catch (error) {
    console.warn("Could not restore employer profile for job creation.", error);
  }
  const logoUrl = user?.profilePicture || "/default-logo.png";
  const companyName = user?.companyName || user?.name || "Your Company";

  const handleChange = (e) => {
    setJob({ ...job, [e.target.name]: e.target.value });
  };

  const handleCompensationChange = (changes) => {
    setJob((current) => ({ ...current, ...changes }));
  };

  const handleGenerateDraft = async () => {
    const tags = [...new Set(roleTags.split(",").map((tag) => tag.trim()).filter(Boolean))];
    if (!job.title.trim()) {
      setGenerationError("Enter a role title before generating a draft.");
      return;
    }
    if (tags.length === 0) {
      setGenerationError("Add at least one role tag, such as React or accessibility.");
      return;
    }
    if (tags.length > 20) {
      setGenerationError("Use no more than 20 role tags.");
      return;
    }

    setGeneratingDraft(true);
    setGenerationError("");
    setGeneratedDraft(null);
    try {
      const response = await apiClient.post("/ai/job-description", {
        title: job.title.trim(),
        tags,
        location: job.location.trim() || null,
        employmentType: job.type || null,
        workMode: job.workMode || null,
      });
      setGeneratedDraft(response.data);
    } catch (error) {
      setGenerationError(
        error.response?.data?.message ||
        "We couldn't generate a draft right now. Please try again."
      );
    } finally {
      setGeneratingDraft(false);
    }
  };

  const handleUseDraft = () => {
    if (!generatedDraft) return;
    setJob((current) => ({
      ...current,
      title: generatedDraft.title || current.title,
      description: generatedDraft.description,
      responsibilities: generatedDraft.responsibilities || [],
      requiredSkills: generatedDraft.requiredSkills || [],
    }));
    setGeneratedDraft(null);
    setGenerationError("");
    toast.success("Draft added. Review and edit it before publishing.");
  };

  const handleListInput = (key) => {
    if (inputField.trim()) {
      setJob({ ...job, [key]: [...job[key], inputField.trim()] });
      setInputField("");
    }
  };

  const removeItem = (key, index) => {
    const updated = [...job[key]];
    updated.splice(index, 1);
    setJob({ ...job, [key]: updated });
  };

  return (
    <div className="min-h-screen bg-white py-10 px-4 sm:px-6 overflow-x-hidden">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-6">
        <img
          src={logoUrl}
          alt="Company Logo"
          className="w-14 h-14 object-contain rounded border"
        />
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#6B3F27]">{companyName}</h1>
          <p className="text-gray-500 text-sm sm:text-base">You're now creating a new job post.</p>
        </div>
      </div>

      <div className="w-full max-w-3xl mx-auto bg-white border border-gray-200 rounded-2xl shadow-md p-6 sm:p-8">
        <div className="mb-6">
          <div className="flex items-center justify-between gap-3 text-sm sm:text-base text-gray-600 mb-2">
            <span>Step {step} of 5</span>
            <span className="font-medium">Progress</span>
          </div>
          <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#6B3F27] transition-all duration-300"
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </div>
        </div>

        {step === 1 && (
          <>
            <div className="mb-5">
              <h2 className="text-xl sm:text-2xl font-bold text-[#6B3F27]">Step 1: Job Basics</h2>
              <p className="mt-1 text-sm text-gray-500">Start with the essentials or create an editable first draft.</p>
            </div>
            <label className="block mb-1 font-medium">Job Title</label>
            <input
              name="title"
              value={job.title}
              onChange={handleChange}
              placeholder="e.g. Frontend Developer"
              className="w-full border rounded px-3 py-2 mb-4 focus:ring-2 focus:ring-[#6B3F27]"
            />
            <div className="mb-5 overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-blue-50 p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/20">
                  <FaMagic />
                </span>
                <div>
                  <h3 className="font-bold text-slate-900">Build a first draft</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    Add a few role skills or focus areas. HireHub will draft the overview, responsibilities, and skills for you to review.
                  </p>
                </div>
              </div>
              <label htmlFor="role-tags" className="mt-4 block text-xs font-bold uppercase tracking-wide text-slate-600">
                Role tags
              </label>
              <input
                id="role-tags"
                value={roleTags}
                onChange={(event) => setRoleTags(event.target.value)}
                placeholder="React, TypeScript, accessibility, design systems"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              />
              <div className="mt-3 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
                <span className="text-[11px] text-slate-500">Comma-separated · up to 20 tags · draft only, not auto-published</span>
                <button
                  type="button"
                  onClick={handleGenerateDraft}
                  disabled={generatingDraft}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-65 sm:w-auto"
                >
                  {generatingDraft ? <><FaSpinner className="animate-spin" /> Generating draft...</> : <><FaMagic /> Generate draft</>}
                </button>
              </div>
              {generationError && <p role="alert" className="mt-3 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{generationError}</p>}
              {generatedDraft && (
                <div className="mt-4 rounded-xl border border-indigo-100 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <FaCheckCircle className="text-emerald-600" /> {generatedDraft.template ? "Template" : "AI"} draft ready to review
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">Review for accuracy before publishing</span>
                  </div>
                  <h4 className="mt-3 text-sm font-bold text-indigo-900">{generatedDraft.title}</h4>
                  <p className="mt-1 max-h-32 overflow-auto whitespace-pre-line text-xs leading-5 text-slate-600">{generatedDraft.description}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">Responsibilities</p>
                      <ul className="space-y-1">
                        {generatedDraft.responsibilities?.map((item) => (
                          <li key={item} className="text-xs leading-5 text-slate-600">• {item}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">Required skills</p>
                      <div className="flex flex-wrap gap-1.5">
                        {generatedDraft.requiredSkills?.map((skill) => (
                          <span key={skill} className="rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-700">{skill}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleUseDraft}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-700"
                  >
                    Use this draft <FaArrowRight />
                  </button>
                </div>
              )}
            </div>
            <label className="block mb-1 font-medium">Description</label>
            <textarea
              name="description"
              value={job.description}
              onChange={handleChange}
              placeholder="Describe the job..."
              className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-[#6B3F27]"
              rows={5}
            />
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="text-xl font-bold text-[#6B3F27] mb-4">Step 2: Job Details</h2>
            <label className="block mb-1 font-medium">Location</label>
            <input
              name="location"
              value={job.location}
              onChange={handleChange}
              placeholder="e.g. New York, NY"
              className="w-full border rounded px-3 py-2 mb-4 focus:ring-2 focus:ring-[#6B3F27]"
            />
            <label className="block mb-1 font-medium">Job Type</label>
            <select
              name="type"
              value={job.type}
              onChange={handleChange}
              className="w-full border rounded px-3 py-2 mb-4 focus:ring-2 focus:ring-[#6B3F27]"
            >
              <option value="">Select type</option>
              <option value="FULL_TIME">Full Time</option>
              <option value="PART_TIME">Part Time</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="CONTRACT">Contract</option>
            </select>
            <label className="block mb-1 font-medium">Work Mode</label>
            <select
              name="workMode"
              value={job.workMode}
              onChange={handleChange}
              className="w-full border rounded px-3 py-2 focus:ring-2 focus:ring-[#6B3F27]"
            >
              <option value="">Select mode</option>
              <option value="ONSITE">Onsite</option>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
            </select>
            <CompensationFields job={job} onChange={handleCompensationChange} />
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="text-xl sm:text-2xl font-bold text-[#6B3F27] mb-4">Step 3: Responsibilities</h2>
            <div className="flex flex-col sm:flex-row gap-2 mb-2">
              <input
                value={inputField}
                onChange={(e) => setInputField(e.target.value)}
                className="w-full flex-1 border p-2 rounded"
                placeholder="e.g. Build UI components"
              />
              <button
                onClick={() => handleListInput("responsibilities")}
                className="w-full sm:w-auto bg-[#6B3F27] text-white px-4 py-2 rounded"
              >
                Add
              </button>
            </div>
            <div className="grid gap-2 mt-4">
              {job.responsibilities.map((item, i) => (
                <div
                  key={i}
                  className="flex justify-between items-center bg-gray-100 px-4 py-2 rounded shadow-sm"
                >
                  <span className="text-gray-800 font-medium">{i + 1}. {item}</span>
                  <button
                    onClick={() => removeItem("responsibilities", i)}
                    className="text-red-600 hover:text-red-800"
                  >✕</button>
                </div>
              ))}
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <h2 className="text-xl sm:text-2xl font-bold text-[#6B3F27] mb-4">Step 4: Required Skills</h2>
            <div className="flex flex-col sm:flex-row gap-2 mb-2">
              <input
                value={inputField}
                onChange={(e) => setInputField(e.target.value)}
                className="w-full flex-1 border p-2 rounded"
                placeholder="e.g. React, JavaScript"
              />
              <button
                onClick={() => handleListInput("requiredSkills")}
                className="w-full sm:w-auto bg-[#6B3F27] text-white px-4 py-2 rounded"
              >
                Add
              </button>
            </div>
            <div className="grid gap-2 mt-4">
              {job.requiredSkills.map((item, i) => (
                <div
                  key={i}
                  className="flex justify-between items-center bg-gray-100 px-4 py-2 rounded shadow-sm"
                >
                  <span className="text-gray-800 font-medium">{i + 1}. {item}</span>
                  <button
                    onClick={() => removeItem("requiredSkills", i)}
                    className="text-red-600 hover:text-red-800"
                  >✕</button>
                </div>
              ))}
            </div>
          </>
        )}

        {step === 5 && (
          <>
            <h2 className="text-xl sm:text-2xl font-bold text-[#6B3F27] mb-4">Step 5: Screening Questions</h2>
            <div className="flex flex-col sm:flex-row gap-2 mb-2">
              <input
                value={inputField}
                onChange={(e) => setInputField(e.target.value)}
                className="w-full flex-1 border p-2 rounded"
                placeholder="e.g. What is your expected salary?"
              />
              <button
                onClick={() => handleListInput("screeningQuestions")}
                className="w-full sm:w-auto bg-[#6B3F27] text-white px-4 py-2 rounded"
              >
                Add
              </button>
            </div>
            <div className="grid gap-2 mt-4">
              {job.screeningQuestions.map((item, i) => (
                <div
                  key={i}
                  className="flex justify-between items-center bg-gray-100 px-4 py-2 rounded shadow-sm"
                >
                  <span className="text-gray-800 font-medium">{i + 1}. {item}</span>
                  <button
                    onClick={() => removeItem("screeningQuestions", i)}
                    className="text-red-600 hover:text-red-800"
                  >✕</button>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="mt-8 flex justify-between">
          {step > 1 && (
            <button
              onClick={() => setStep(step - 1)}
              className="px-4 py-2 bg-gray-300 text-gray-800 rounded"
            >
              Back
            </button>
          )}
          {step < 5 ? (
            <button
              onClick={() => {
                if (
                  (step === 1 && (!job.title.trim() || !job.description.trim())) ||
                  (step === 2 && (!job.location.trim() || !job.type || !job.workMode)) ||
                  (step === 3 && job.responsibilities.length === 0) ||
                  (step === 4 && job.requiredSkills.length === 0)
                ) {
                  toast.error("🚫 Please complete all required fields before proceeding.");
                  return;
                }
                setStep(step + 1);
              }}

              className="px-4 py-2 bg-[#6B3F27] text-white rounded hover:bg-[#5C3421]"
            >
              Next
            </button>
          ) : (
            <button
              onClick={async () => {
                try {
                  const token = localStorage.getItem("token");
                  const res = await fetch(`${API_URL}/jobs`, {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                      Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(job),
                  });

                  if (!res.ok) throw new Error("Failed to create job");

                  const data = await res.json();
                  const jobId = data.jobId;

                  const result = await Swal.fire({
                    title: "🎉 Job Created!",
                    text: "Do you want to preview the job now?",
                    icon: "success",
                    showCancelButton: true,
                    confirmButtonText: "Yes, show me",
                    cancelButtonText: "No, stay here",
                  });

                  if (result.isConfirmed && jobId) {
                    navigate(`/employer/jobs/${jobId}`);
                  } else if (!jobId) {
                    Swal.fire("⚠️ Job created, but preview ID not available.");
                  }
                } catch (err) {
                  Swal.fire("Error", err.message, "error");
                }
              }}
              className="px-4 py-2 bg-[#6B3F27] text-white rounded"
            >
              Submit Job
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
