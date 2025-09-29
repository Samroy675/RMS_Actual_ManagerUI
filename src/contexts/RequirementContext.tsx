import React, { createContext, useState, useContext, useEffect } from "react";
import type { ReactNode } from "react";
import type { JobRequirement } from "../data";
import {
  getJobRequirements,
  addJobRequirement,
  updateJobRequirement,
  deleteJobRequirement,
} from "../services/api/requirements";

interface JobContextType {
  jobs: JobRequirement[];
  approveJob: (id: number) => Promise<void>;
  addJob: (job: Partial<JobRequirement>) => Promise<JobRequirement | null>;
  updateJob: (job: JobRequirement) => Promise<JobRequirement | null>;
  deleteJob: (id: number) => Promise<void>;
}

export const JobContext = createContext<JobContextType | undefined>(undefined);

export const JobProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [jobs, setJobs] = useState<JobRequirement[]>([]);

 useEffect(() => {
  (async () => {
    try {
      const allJobs = await getJobRequirements();
      const currentUser = JSON.parse(localStorage.getItem("currentUser") || "{}");

      const managerJobs = allJobs.filter(
        (job) => job.managerId === currentUser.user_id
      );

      setJobs(managerJobs);
    } catch (err) {
      console.error("Failed to load job requirements", err);
    }
  })();
}, []);

  const approveJob = async (id: number) => {
    try {
      const job = jobs.find(
        (j) => j.requirementId === id || (j as any).job_requirement_id === id
      );
      if (!job) return;

      const updated = await updateJobRequirement(id, {
        ...job,
        status: "Approved",
      });
      setJobs((prev) =>
        prev.map((j) =>
          ((j as any).id ?? (j as any).job_requirement_id) === (updated as any).id
            ? updated
            : j
        )
      );
    } catch (err) {
      console.error("approveJob error", err);
    }
  };

 const addJob = async (job: Partial<JobRequirement>) => {
  try {
    await addJobRequirement(job); // Don't use the response
    const allJobs = await getJobRequirements(); // ✅ Re-fetch all jobs
    const currentUser = JSON.parse(localStorage.getItem("currentUser") || "{}");

    const managerJobs = allJobs.filter(
      (job) => job.managerId === currentUser.user_id
    );

    setJobs(managerJobs); // ✅ Update state with full data
    return null;
  } catch (err) {
    console.error("addJob error", err);
    return null;
  }
};

  const updateJob = async (job: JobRequirement) => {
    try {
      const updated = await updateJobRequirement(job.requirementId, job);
      setJobs((prev) =>
        prev.map((j) =>
          j.requirementId === updated.requirementId ? updated : j
        )
      );
      return updated;
    } catch (err) {
      console.error("updateJob error", err);
      return null;
    }
  };

  const deleteJob = async (id: number) => {
    try {
      await deleteJobRequirement(id);
      setJobs((prev) =>
        prev.filter(
          (j) => ((j as any).id ?? (j as any).job_requirement_id) !== id
        )
      );
    } catch (err) {
      console.error("deleteJob error", err);
    }
  };

  return (
    <JobContext.Provider
      value={{ jobs, approveJob, addJob, updateJob, deleteJob }}
    >
      {children}
    </JobContext.Provider>
  );
};

export const useJobs = () => {
  const context = useContext(JobContext);
  if (!context) {
    throw new Error("useJobs must be used within a JobProvider");
  }
  return context;
};