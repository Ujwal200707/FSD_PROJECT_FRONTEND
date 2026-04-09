import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@components/layout/Layout";
import StatCard from "@components/dashboard/StatCard";

import {
  FaBook,
  FaUsers,
  FaClipboardList,
  FaCheckCircle,
  FaEye,
  FaSyncAlt,
  FaDownload
} from "react-icons/fa";

import { getCurrentUser } from "@utils/auth";
import {
  getCourses,
  getEnrollments,
  getAssignments,
  getSubmissions,
  gradeSubmission,
} from "@utils/courses";

import "./TeacherDashboard.css";

function TeacherDashboard() {
  const navigate = useNavigate();
  const currentUser = useMemo(() => getCurrentUser(), []);
  const teacherId = currentUser?.id;

  const [instructorCourses, setInstructorCourses] = useState([]);
  const [pendingSubmissions, setPendingSubmissions] = useState([]);
  const [courseStats, setCourseStats] = useState({
    totalCourses: 0,
    activeStudents: 0,
    pendingGrades: 0,
    totalSubmissions: 0,
  });

  const [gradingInputs, setGradingInputs] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const loadDashboardData = useCallback(() => {
    if (!teacherId) {
      setError("Teacher ID not found");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const courses = getCourses();
      const instructorCourseList = courses.filter(
        (c) => c.instructorId === teacherId || c.instructor === currentUser?.name
      );

      setInstructorCourses(instructorCourseList);

      const submissions = getSubmissions();
      const assignments = getAssignments();
      const courseIds = instructorCourseList.map((c) => c.id);

      const relevantSubmissions = submissions
        .filter((s) => {
          const assignment = assignments.find((a) => a.id === s.assignmentId);
          return assignment && courseIds.includes(assignment.courseId);
        })
        .map((s) => {
          const assignment = assignments.find((a) => a.id === s.assignmentId);
          const course = instructorCourseList.find(
            (c) => c.id === assignment?.courseId
          );
          return {
            ...s,
            assignmentTitle: assignment?.title || "Assignment",
            courseName: course?.title || "Course",
          };
        });

      const pending = relevantSubmissions.filter(
        (s) => s.grade === undefined || s.grade === null
      );

      setPendingSubmissions(pending);

      const enrollments = getEnrollments();
      const studentCount = new Set(
        enrollments
          .filter((e) => courseIds.includes(e.courseId))
          .map((e) => e.studentId)
      ).size;

      setCourseStats({
        totalCourses: instructorCourseList.length,
        activeStudents: studentCount,
        pendingGrades: pending.length,
        totalSubmissions: relevantSubmissions.length,
      });

    } catch (err) {
      setError("Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, [teacherId, currentUser?.name, refreshKey]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleGrade = (submissionId) => {
    const grade = gradingInputs[submissionId];

    if (!grade) {
      setError("Enter grade");
      return;
    }

    try {
      gradeSubmission(submissionId, grade, "");

      setPendingSubmissions((prev) =>
        prev.filter((s) => s.id !== submissionId)
      );

      setRefreshKey((p) => p + 1);
    } catch {
      setError("Failed to grade");
    }
  };

  if (loading) {
    return (
      <Layout>
        <p>Loading...</p>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="teacher-dashboard">

        {error && <div className="alert alert-danger">{error}</div>}

        {/* Stats */}
        <div className="stats-grid">
          <StatCard title="Courses" value={courseStats.totalCourses} icon={<FaBook />} />
          <StatCard title="Students" value={courseStats.activeStudents} icon={<FaUsers />} />
          <StatCard title="Pending" value={courseStats.pendingGrades} icon={<FaClipboardList />} />
          <StatCard title="Submissions" value={courseStats.totalSubmissions} icon={<FaCheckCircle />} />
        </div>

        <button onClick={() => setRefreshKey(p => p + 1)}>
          <FaSyncAlt />
        </button>

        {/* Courses */}
        <section>
          <h3>My Courses</h3>

          <div className="courses-grid">
            {instructorCourses.map((course) => {

              const assignments = getAssignments().filter(a => a.courseId === course.id);

              const submissionCount = getSubmissions().filter(s =>
                assignments.some(a => a.id === s.assignmentId)
              ).length;

              return (
                <div key={course.id} className="course-card-teacher">
                  <h4>{course.title}</h4>
                  <p>{submissionCount} submissions</p>

                  <button onClick={() => navigate(`/course/${course.id}`)}>
                    <FaEye /> View
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pending Submissions */}
        <section>
          <h3>Pending Submissions</h3>

          {pendingSubmissions.length === 0 ? (
            <p>No submissions</p>
          ) : (
            <div>
              {pendingSubmissions.map((submission) => (
                <div key={submission.id} className="submission-card">

                  <h4>{submission.studentName}</h4>
                  <p>{submission.assignmentTitle}</p>
                  <p>{submission.courseName}</p>

                  {/* ✅ Download */}
                  <a
                    href={submission.fileUrl || submission.file}
                    download
                    target="_blank"
                    rel="noreferrer"
                  >
                    <FaDownload /> Download
                  </a>

                  {/* ✅ Grade input */}
                  <input
                    type="number"
                    placeholder="Marks"
                    value={gradingInputs[submission.id] || ""}
                    onChange={(e) =>
                      setGradingInputs({
                        ...gradingInputs,
                        [submission.id]: e.target.value,
                      })
                    }
                  />

                  {/* ✅ Submit grade */}
                  <button onClick={() => handleGrade(submission.id)}>
                    Submit
                  </button>

                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </Layout>
  );
}

export default TeacherDashboard;