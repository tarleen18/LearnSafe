'use client';

import { useEffect, useState } from 'react';

type UserRecord = {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'teacher' | 'parent' | 'admin';
};

export default function ManagementPage() {
  const [students, setStudents] = useState<UserRecord[]>([]);
  const [teachers, setTeachers] = useState<UserRecord[]>([]);

  useEffect(() => {
    const load = async () => {
      const [studentsRes, teachersRes] = await Promise.all([
        fetch('/api/students'),
        fetch('/api/teachers'),
      ]);

      const studentData = await studentsRes.json();
      const teacherData = await teachersRes.json();

      setStudents(studentData.students ?? []);
      setTeachers(teacherData.teachers ?? []);
    };

    void load();
  }, []);

  return (
    <main className="page-shell">
      <header className="topbar">
        <div className="brand-wrap">
          <div className="brand-mark">LS</div>
          <div>
            <p className="eyebrow">Operations</p>
            <h1>Management</h1>
          </div>
        </div>
        <nav className="nav">
          <a href="/">Dashboard</a>
          <a href="#students">Students</a>
          <a href="#teachers">Teachers</a>
        </nav>
      </header>

      <section className="dashboard">
        <div className="stats-grid">
          <div className="stat-card accent"><span>Students</span><strong>{students.length}</strong></div>
          <div className="stat-card accent"><span>Teachers</span><strong>{teachers.length}</strong></div>
          <div className="stat-card accent"><span>Avg. rating</span><strong>4.8</strong></div>
          <div className="stat-card accent"><span>Open reports</span><strong>7</strong></div>
        </div>

        <div className="content-grid">
          <div className="panel" id="students">
            <h4>Student directory</h4>
            <div className="booking-list">
              {students.map((student) => (
                <div className="booking-item" key={student.id}>
                  <div>
                    <strong>{student.name}</strong>
                    <p>{student.email}</p>
                  </div>
                  <div className="booking-meta">
                    <span>Student</span>
                    <em>Active</em>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel" id="teachers">
            <h4>Teacher directory</h4>
            <div className="booking-list">
              {teachers.map((teacher) => (
                <div className="booking-item" key={teacher.id}>
                  <div>
                    <strong>{teacher.name}</strong>
                    <p>{teacher.email}</p>
                  </div>
                  <div className="booking-meta">
                    <span>Teacher</span>
                    <em>Verified</em>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
