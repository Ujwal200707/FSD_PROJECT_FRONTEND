import React, { useRef, useState } from "react";
import Layout from "@components/layout/Layout";
import { FaUpload, FaDownload } from "react-icons/fa";
import { submitAssignment } from "../services/assignments";
import { getCurrentUser } from "@utils/auth";
import { getSubmissions, gradeSubmission } from "@utils/courses";
import "./Assignments.css";

const Assignments = () => {
  const currentUser = getCurrentUser();

  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null);
  const [submittedIds, setSubmittedIds] = useState([]);
  const [grades, setGrades] = useState({}); // ✅ NEW

  const fileInputRef = useRef(null);

  const assignments = [
    { id: 1, title: "React Assignment", description: "Build a React App" },
    { id: 2, title: "Java Assignment", description: "Create Spring Boot API" },
    { id: 3, title: "Python Assignment", description: "Data Analysis with Pandas" },
    { id: 4, title: "Database Assignment", description: "Design a SQL Database" },
    { id: 5, title: "DevOps Assignment", description: "Set up CI/CD Pipeline" },
    { id: 6, title: "Mobile App Assignment", description: "Build a Flutter App" },
    { id: 7, title: "Machine Learning Assignment", description: "Train a ML Model" },
    { id: 8, title: "Cloud Computing Assignment", description: "Deploy on AWS" },
    { id: 9, title: "Cybersecurity Assignment", description: "Penetration Testing" },
    { id: 10, title: "UI/UX Design Assignment", description: "Design a User Interface" }
  ];

  const role = currentUser?.role ? String(currentUser.role).toLowerCase() : "student";

  const submissions = getSubmissions();

  const submissionCounts = submissions.reduce((acc, s) => {
    const key = String(s.assignmentId);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const handleUploadClick = (id) => {
    setSelectedAssignmentId(id);
    fileInputRef.current.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setUploading(true);
      setMessage("");

      await submitAssignment(selectedAssignmentId, file, currentUser?.username);

      setSubmittedIds((prev) => [...prev, selectedAssignmentId]);
      setMessage("Submitted successfully ✅");
    } catch (err) {
      setMessage("Submission failed ❌");
    } finally {
      setUploading(false);
      setSelectedAssignmentId(null);
      e.target.value = "";
    }
  };

  const handleGrade = (submissionId) => {
    const grade = grades[submissionId];
    if (!grade) {
      setMessage("Enter grade ❌");
      return;
    }

    gradeSubmission(submissionId, grade, "");
    setMessage("Graded successfully ✅");
  };

  return (
    <Layout>
      <div className="assignments-page">
        <h1>Assignments</h1>

        {message && <div className="alert">{message}</div>}

        <input
          type="file"
          ref={fileInputRef}
          style={{ display: "none" }}
          onChange={handleFileChange}
        />

        <div className="assignment-list">
          {assignments.map((a) => {

            const assignmentSubmissions = submissions.filter(
              (s) => String(s.assignmentId) === String(a.id)
            );

            return (
              <div key={a.id} className="assignment-card">
                <h3>{a.title}</h3>
                <p>{a.description}</p>

                {/* STUDENT VIEW */}
                {role === "student" ? (
                  submittedIds.includes(a.id) ? (
                    <span className="submitted">✔ Submitted</span>
                  ) : (
                    <button
                      onClick={() => handleUploadClick(a.id)}
                      disabled={uploading}
                      className="submit-btn"
                    >
                      <FaUpload /> {uploading ? "Uploading..." : "Submit"}
                    </button>
                  )
                ) : (
                  <>
                    {/* TEACHER VIEW */}
                    <div style={{ color: '#6b7280' }}>
                      {assignmentSubmissions.length} submissions
                    </div>

                    {/* ✅ SHOW SUBMISSIONS */}
                    {assignmentSubmissions.map((s) => (
                      <div key={s.id} style={{ marginTop: "10px", borderTop: "1px solid #ddd", paddingTop: "10px" }}>

                        <p><b>{s.studentName}</b></p>

                        {/* DOWNLOAD */}
                        <a
                          href={s.fileUrl || s.file}
                          download
                          target="_blank"
                          rel="noreferrer"
                        >
                          <FaDownload /> Download
                        </a>

                        {/* GRADE INPUT */}
                        <input
                          type="number"
                          placeholder="Marks"
                          value={grades[s.id] || ""}
                          onChange={(e) =>
                            setGrades({
                              ...grades,
                              [s.id]: e.target.value,
                            })
                          }
                        />

                        {/* SUBMIT */}
                        <button onClick={() => handleGrade(s.id)}>
                          Submit Grade
                        </button>

                      </div>
                    ))}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
};

export default Assignments;