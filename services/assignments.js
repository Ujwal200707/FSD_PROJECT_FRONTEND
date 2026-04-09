import API from './api';
import { getCurrentUser } from "../utils/auth";
import { saveSubmission } from "../utils/courses.js";

export async function getAllAssignments() {
  const res = await API.get('/assignments');
  return res.data;
}

export async function createAssignment(payload) {
  const res = await API.post('/assignments', payload);
  return res.data;
}

export async function submitAssignment(id, file, studentUsername) {
  const current = getCurrentUser();
  const username =
    studentUsername ||
    current?.username ||
    current?.email ||
    current?.name ||
    '';

  const form = new FormData();
  form.append('file', file);
  if (username) form.append('studentUsername', username);

  const res = await API.post(`/assignments/${id}/submit`, form, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });

  // ✅ IMPORTANT FIX: ensure fileUrl always exists
  const fileUrl = res.data?.fileUrl
    ? res.data.fileUrl
    : URL.createObjectURL(file);

  const submissionData = {
    id: res.data?.id || String(Date.now()),
    assignmentId: id,
    studentId: current?.id || '',
    studentName: current?.name || username,
    studentUsername: username,
    submittedAt: new Date().toISOString(),

    fileUrl: fileUrl,          // ✅ WORKING DOWNLOAD
    fileName: file.name,       // ✅ PROPER FILE NAME

    status: 'submitted',
    grade: null,
    feedback: '',
  };

  // save locally for dashboard
  saveSubmission(submissionData);

  return res.data;
}

export async function gradeSubmission(subId, grade, feedback) {
  const res = await API.post(
    `/assignments/submission/${subId}/grade?grade=${grade}` +
    (feedback ? `&feedback=${encodeURIComponent(feedback)}` : '')
  );
  return res.data;
}

export async function getSubmissions(assignmentId) {
  const res = await API.get(`/assignments/${assignmentId}/submissions`);
  return res.data;
}