'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import type { SafeUser, Booking, Report, TeacherUpdate, ChatMessage, PublicAppData, Role, Teacher } from '@/lib/storage';

// ── Static data (client-side only) ────────────────────────────────────────────

const teacherProfiles: Teacher[] = [
  { id: 't1', name: 'Aisha Verma', subject: 'Mathematics', rating: 4.9, status: 'verified' },
  { id: 't2', name: 'Rohan Iyer', subject: 'Physics', rating: 4.8, status: 'verified' },
  { id: 't3', name: 'Meera Nair', subject: 'Chemistry', rating: 4.7, status: 'pending' },
  { id: 't4', name: 'Daniel Kim', subject: 'Coding', rating: 4.9, status: 'verified' },
];

const safetyChecklist = [
  'Parent consent verified for minors',
  'Teacher identity and documents reviewed',
  'Session recording consent policy set',
  'Moderation alerts and reporting flow enabled',
];

const roleDefaults: Record<Role, { email: string; password: string }> = {
  student: { email: 'sana@learnsafe.app', password: 'student123' },
  teacher: { email: 'aisha@learnsafe.app', password: 'teacher123' },
  parent: { email: 'maya@learnsafe.app', password: 'parent123' },
  admin: { email: 'admin@learnsafe.app', password: 'admin123' },
};

const initialChatMessages = [
  { id: 'm1', sender: 'Aisha', text: 'Hi Sana, let\u2019s focus on algebra and revision exercises today.', mine: false },
  { id: 'm2', sender: 'You', text: 'Perfect. I want to practice word problems and the trickier equations.', mine: true },
  { id: 'm3', sender: 'Aisha', text: 'Great. I\u2019ll share the whiteboard and explain each step clearly.', mine: false },
];

type WhiteboardStroke = {
  id: number;
  color: string;
  points: { x: number; y: number }[];
};

const notifications = [
  'Parent consent is confirmed for today\u2019s session.',
  'New worksheet uploaded for algebra revision.',
  'Safety check passed for this class room.',
];

// ── Helpers ────────────────────────────────────────────────────────────────────

const roleMeta: Record<Role, { label: string; title: string; subtitle: string }> = {
  student: { label: 'Student portal', title: 'Find tutors', subtitle: 'Book sessions, track progress, manage consent' },
  teacher: { label: 'Teacher portal', title: 'Manage classes', subtitle: 'Review schedules, update resources, coach students' },
  parent:  { label: 'Parent portal',  title: 'Monitor safety', subtitle: 'View child progress, consent, and sessions' },
  admin:   { label: 'Admin portal',   title: 'Platform ops',   subtitle: 'Moderate, verify teachers, review reports' },
};

// ── Component ──────────────────────────────────────────────────────────────────

export default function Home() {
  const [database, setDatabase] = useState<PublicAppData | null>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<SafeUser | null>(null);
  const [selectedRole, setSelectedRole] = useState<Role>('student');
  const [loginForm, setLoginForm] = useState(roleDefaults.student);
  const [authError, setAuthError] = useState('');
  const [teacherId, setTeacherId] = useState(teacherProfiles[0].id);
  const [sessionDate, setSessionDate] = useState('2026-08-24');
  const [sessionTime, setSessionTime] = useState('5:00 PM');
  const [bookingNote, setBookingNote] = useState('Support for grade 9 revision');
  const [reportText, setReportText] = useState('');
  const [teacherUpdate, setTeacherUpdate] = useState('I am available for an extra session on Thursday evening.');
  const [chatMessage, setChatMessage] = useState('');
  const [chatMessages, setChatMessages] = useState(initialChatMessages);
  const [drawColor, setDrawColor] = useState('#2f6dff');
  const [strokes, setStrokes] = useState<WhiteboardStroke[]>([]);
  const activeStrokeRef = useRef<WhiteboardStroke | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);

  // ── Data loading ──

  const loadDatabase = async () => {
    try {
      const response = await fetch('/api/session');
      const result = await response.json();
      setDatabase(result);
    } catch {
      // silently fail on load -- dashboard will show empty state
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDatabase();

    const savedUser = window.localStorage.getItem('learnsafe-user');
    if (!savedUser) return;

    try {
      const parsed = JSON.parse(savedUser) as SafeUser;
      setUser(parsed);
    } catch {
      window.localStorage.removeItem('learnsafe-user');
    }
  }, []);

  // Auto-fill demo credentials when role changes
  useEffect(() => {
    setLoginForm(roleDefaults[selectedRole]);
  }, [selectedRole]);

  // ── Derived state ──

  const selectedTeacher = useMemo(
    () => teacherProfiles.find((teacher) => teacher.id === teacherId) ?? teacherProfiles[0],
    [teacherId],
  );

  const studentBookings = useMemo(
    () => (database?.bookings ?? []).filter((booking) => booking.studentName === user?.name),
    [database, user],
  );

  const teacherBookings = useMemo(
    () => (database?.bookings ?? []).filter((booking) => booking.teacherName === user?.name),
    [database, user],
  );

  // ── Handlers ──

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:4000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit', // Standardizing on pure JSON body, the server responds with set-cookie
        body: JSON.stringify({
          email: loginForm.email,
          password: loginForm.password,
        }),
      });

      const result = await response.json();
      
      if (!response.ok) {
        setAuthError(result.error ?? 'Invalid credentials.');
        setLoading(false);
        return;
      }
      
      setUser(result.user);
    } catch {
      setAuthError('Connection server failed. Ensure API is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleBooking = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;

    const response = await fetch('/api/booking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentName: user.name,
        teacherName: selectedTeacher.name,
        subject: selectedTeacher.subject,
        date: sessionDate,
        time: sessionTime,
        status: 'confirmed',
        note: bookingNote,
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      setAuthError(result.error ?? 'Booking failed');
      return;
    }

    setDatabase(result.data);
    setSessionDate('2026-08-28');
    setSessionTime('6:30 PM');
    setBookingNote('Follow-up revision plan to be reviewed with the parent');
  };

  const handleReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !reportText.trim()) return;

    const response = await fetch('/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentName: user.name,
        description: reportText,
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      setAuthError(result.error ?? 'Report failed');
      return;
    }

    setDatabase(result.data);
    setReportText('');
  };

  const handleTeacherUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !teacherUpdate.trim()) return;

    const response = await fetch('/api/teacher-update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        teacherName: user.name,
        message: teacherUpdate,
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      setAuthError(result.error ?? 'Update failed');
      return;
    }

    setDatabase(result.data);
    setTeacherUpdate('');
  };

  const handleSendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!chatMessage.trim()) return;

    setChatMessages((current) => [
      ...current,
      {
        id: `m-${Date.now()}`,
        sender: 'You',
        text: chatMessage.trim(),
        mine: true,
      },
    ]);

    if (user?.role === 'student') {
      setTimeout(() => {
        setChatMessages((current) => [
          ...current,
          {
            id: `m-${Date.now() + 1}`,
            sender: 'Aisha',
            text: 'Thanks! I can explain that in the next step.',
            mine: false,
          },
        ]);
      }, 500);
    }

    setChatMessage('');
  };

  // ── Whiteboard handlers ──

  const handleBoardPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const nextPoint = {
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    };

    const stroke: WhiteboardStroke = {
      id: Date.now(),
      color: drawColor,
      points: [nextPoint],
    };

    activeStrokeRef.current = stroke;
    setStrokes((current) => [...current, stroke]);
  };

  const handleBoardPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!boardRef.current || !activeStrokeRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const nextPoint = {
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    };

    setStrokes((current) =>
      current.map((stroke) =>
        stroke.id === activeStrokeRef.current?.id
          ? { ...stroke, points: [...stroke.points, nextPoint] }
          : stroke,
      ),
    );
  };

  const handleBoardPointerUp = () => {
    activeStrokeRef.current = null;
  };

  const clearBoard = () => setStrokes([]);

  const signOut = async () => {
    await fetch('http://localhost:4000/api/auth/logout', { method: 'POST', credentials: 'omit' });
    setUser(null);
    setAuthError('');
  };

  // ── Sub-renders ──

  const renderLiveSession = () => (
    <div className="live-session">
      <div className="video-panel panel">
        <div className="session-header">
          <div>
            <p className="eyebrow">Live session</p>
            <h4>{user?.role === 'teacher' ? 'Teaching room' : 'Study room'}</h4>
          </div>
          <span className="live-badge">Live</span>
        </div>

        <div className="video-stage">
          <div className="video-spotlight">
            <div className="video-avatar">{user?.role === 'teacher' ? 'AV' : user?.role === 'parent' ? 'MK' : user?.role === 'admin' ? 'PS' : 'SK'}</div>
            <div className="video-name">{user?.role === 'teacher' ? 'Aisha Verma' : user?.role === 'parent' ? 'Maya Khan' : user?.role === 'admin' ? 'Priya Shah' : 'Sana Khan'}</div>
            <div className="video-subtitle">Mathematics &bull; 35 minutes</div>
          </div>

          <div className="video-side-cards">
            <div className="mini-video">
              <span>Parent</span>
              <strong>Maya</strong>
            </div>
            <div className="mini-video alt">
              <span>Whiteboard</span>
              <strong>Algebra</strong>
            </div>
          </div>
        </div>

        <div className="whiteboard-toolbar">
          <div className="color-picker">
            {['#2f6dff', '#0c9d6b', '#f6b429', '#d93d4d'].map((color) => (
              <button
                key={color}
                type="button"
                className={drawColor === color ? 'color-swatch active' : 'color-swatch'}
                style={{ background: color }}
                onClick={() => setDrawColor(color)}
                aria-label={`Select ${color} pen`}
              />
            ))}
          </div>
          <button type="button" className="secondary-button" onClick={clearBoard}>Clear board</button>
        </div>

        <div
          ref={boardRef}
          className="whiteboard-board"
          onPointerDown={handleBoardPointerDown}
          onPointerMove={handleBoardPointerMove}
          onPointerUp={handleBoardPointerUp}
          onPointerLeave={handleBoardPointerUp}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Whiteboard">
            {strokes.map((stroke) => (
              <polyline
                key={stroke.id}
                points={stroke.points.map((point) => `${point.x},${point.y}`).join(' ')}
                fill="none"
                stroke={stroke.color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </svg>
        </div>

        <div className="session-controls">
          <button type="button" className="secondary-button">Mute</button>
          <button type="button" className="secondary-button">Camera</button>
          <button type="button" className="secondary-button">Share</button>
          <a href="/live" className="secondary-button" style={{ textDecoration: 'none', textAlign: 'center' }}>Open full session</a>
          <button type="button" className="primary-button danger">End call</button>
        </div>
      </div>

      <div className="chat-panel panel">
        <div className="session-header">
          <div>
            <p className="eyebrow">Messages</p>
            <h4>Session chat</h4>
          </div>
          <div className="notification-pill">{notifications.length}</div>
        </div>

        <div className="notification-list">
          {notifications.map((item) => (
            <div key={item} className="notification-item">{item}</div>
          ))}
        </div>

        <div className="chat-thread">
          {chatMessages.map((message) => (
            <div key={message.id} className={message.mine ? 'chat-bubble me' : 'chat-bubble'}>
              <span>{message.sender}</span>
              <p>{message.text}</p>
            </div>
          ))}
        </div>

        <form onSubmit={handleSendMessage} className="chat-form">
          <input
            value={chatMessage}
            onChange={(event) => setChatMessage(event.target.value)}
            placeholder="Type a message..."
          />
          <button type="submit" className="primary-button">Send</button>
        </form>
      </div>
    </div>
  );

  // ── Stats ──

  const studentStats = [
    { label: 'Upcoming sessions', value: String(studentBookings.length) },
    { label: 'Teacher verification', value: '92%' },
    { label: 'Open reports', value: String((database?.reports ?? []).length) },
    { label: 'Parent consent', value: '87%' },
  ];

  const parentStats = [
    { label: 'Child sessions', value: '3' },
    { label: 'Consent status', value: 'Approved' },
    { label: 'Safety score', value: '99%' },
    { label: 'Next check-in', value: 'Today' },
  ];

  const adminStats = [
    { label: 'Active teachers', value: '128' },
    { label: 'Review queue', value: '14' },
    { label: 'Reports filed', value: String((database?.reports ?? []).length) },
    { label: 'Trust score', value: '96%' },
  ];

  const teacherStats = [
    { label: 'Sessions today', value: String(teacherBookings.length || 1) },
    { label: 'Average rating', value: '4.9' },
    { label: 'Students active', value: String(Math.max(teacherBookings.length * 8, 18)) },
    { label: 'Verification', value: 'Verified' },
  ];

  // ── Parent dashboard ──

  const renderParentDashboard = () => (
    <>
      <div className="stats-grid">
        {parentStats.map((stat) => (
          <div key={stat.label} className="stat-card accent">
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </div>
        ))}
      </div>

      <div className="content-grid">
        <div className="panel">
          <h4>Child progress overview</h4>
          <div className="booking-list">
            <div className="booking-item">
              <div>
                <strong>Sana Khan</strong>
                <p>Algebra revision</p>
              </div>
              <div className="booking-meta">
                <span>Today</span>
                <span>5:00 PM</span>
                <em>Approved</em>
              </div>
            </div>
            <div className="booking-item">
              <div>
                <strong>Sana Khan</strong>
                <p>Problem solving practice</p>
              </div>
              <div className="booking-meta">
                <span>Thu</span>
                <span>4:30 PM</span>
                <em>Pending</em>
              </div>
            </div>
          </div>
        </div>

        <div className="panel">
          <h4>Consent checklist</h4>
          <ul className="feature-list">
            <li>Lesson recording consent approved</li>
            <li>Teacher identity check passed</li>
            <li>Parental consent received</li>
            <li>Session notes shared with guardian</li>
          </ul>
        </div>
      </div>
    </>
  );

  // ── Admin dashboard ──

  const renderAdminDashboard = () => (
    <>
      <div className="stats-grid">
        {adminStats.map((stat) => (
          <div key={stat.label} className="stat-card accent">
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </div>
        ))}
      </div>

      <div className="content-grid">
        <div className="panel">
          <h4>Moderation queue</h4>
          <div className="booking-list">
            <div className="booking-item">
              <div>
                <strong>Teacher verification</strong>
                <p>3 educator profiles need review</p>
              </div>
              <div className="booking-meta">
                <span>High</span>
                <em>Review</em>
              </div>
            </div>
            <div className="booking-item">
              <div>
                <strong>Safety notice</strong>
                <p>One session report requires approval</p>
              </div>
              <div className="booking-meta">
                <span>New</span>
                <em>Action</em>
              </div>
            </div>
          </div>
        </div>

        <div className="panel">
          <h4>Platform health</h4>
          <ul className="feature-list">
            <li>Teacher background checks up to date</li>
            <li>Child safety alerts monitored around the clock</li>
            <li>Consent and attendance compliance stable</li>
            <li>System policy checks automated daily</li>
          </ul>
        </div>
      </div>
    </>
  );

  // ── Loading state ──

  if (loading) {
    return (
      <main className="page-shell">
        <header className="topbar">
          <div className="brand-wrap">
            <div className="brand-mark">LS</div>
            <div>
              <p className="eyebrow">Child-safe learning</p>
              <h1>LearnSafe</h1>
            </div>
          </div>
        </header>
        <section className="dashboard" style={{ textAlign: 'center', padding: '80px 0' }}>
          <p style={{ color: 'var(--muted)', fontSize: '1.1rem' }}>Loading platform...</p>
        </section>
      </main>
    );
  }

  // ── Unauthenticated ──

  if (!user) {
    return (
      <main className="page-shell">
        <header className="topbar">
          <div className="brand-wrap">
            <div className="brand-mark">LS</div>
            <div>
              <p className="eyebrow">Child-safe learning</p>
              <h1>LearnSafe</h1>
            </div>
          </div>
          <nav className="nav">
            <a href="#features">Features</a>
            <a href="#safety">Safety</a>
            <a href="#login">Login</a>
          </nav>
        </header>

        <section className="hero">
          <div className="hero-copy">
            <span className="badge">Trusted learning platform</span>
            <h2>Safe online learning for students, parents, and teachers.</h2>
            <p>
              LearnSafe connects families with verified tutors, gives students a secure way to
              book sessions, and gives teachers a structured platform for teaching, consent, and student support.
            </p>

            <div className="portal-grid">
              {(['student', 'teacher', 'parent', 'admin'] as Role[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  className={selectedRole === role ? `portal-card ${role} active` : `portal-card ${role}`}
                  onClick={() => setSelectedRole(role)}
                >
                  <span className="portal-label">{roleMeta[role].label}</span>
                  <strong>{roleMeta[role].title}</strong>
                  <small>{roleMeta[role].subtitle}</small>
                </button>
              ))}
            </div>

            <ul className="mini-metrics">
              <li>
                <strong>9.8k</strong>
                <span>Sessions booked</span>
              </li>
              <li>
                <strong>98%</strong>
                <span>Verified teachers</span>
              </li>
              <li>
                <strong>24/7</strong>
                <span>Trust &amp; Safety</span>
              </li>
            </ul>
          </div>

          <div className="auth-stack" id="login">
            <div className="auth-card primary">
              <h3>{roleMeta[selectedRole].label} sign in</h3>
              <form onSubmit={handleLogin}>
                <label>
                  Email
                  <input
                    type="email"
                    value={loginForm.email}
                    onChange={(event) => setLoginForm((current) => ({ ...current, email: event.target.value }))}
                    placeholder={roleDefaults[selectedRole].email}
                  />
                </label>

                <label>
                  Password
                  <input
                    type="password"
                    value={loginForm.password}
                    onChange={(event) => setLoginForm((current) => ({ ...current, password: event.target.value }))}
                    placeholder={roleDefaults[selectedRole].password}
                  />
                </label>

                {authError ? <div className="error-banner">{authError}</div> : null}

                <button type="submit" className="primary-button full">
                  Continue to {selectedRole} dashboard
                </button>
              </form>
            </div>

            <div className="auth-card secondary">
              <h4>Demo accounts</h4>
              <div className="chip-row">
                <span className="chip">Student: sana@learnsafe.app / student123</span>
                <span className="chip">Teacher: aisha@learnsafe.app / teacher123</span>
                <span className="chip">Parent: maya@learnsafe.app / parent123</span>
                <span className="chip">Admin: admin@learnsafe.app / admin123</span>
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  // ── Authenticated dashboard ──

  return (
    <main className="page-shell">
      <header className="topbar">
        <div className="brand-wrap">
          <div className="brand-mark">LS</div>
          <div>
            <p className="eyebrow">Child-safe learning</p>
            <h1>LearnSafe</h1>
          </div>
        </div>

        <nav className="nav">
          <a href="#features">Features</a>
          <a href="#safety">Safety</a>
          <a href="#dashboard">Dashboard</a>
          <a href="/live">Live session</a>
          <a href="/management">Management</a>
          <div className="notification-bell" aria-label="Notifications">
            &#128276;
            <span>{notifications.length}</span>
          </div>
        </nav>

        <div className="user-pill">
          <span>{user.name}</span>
          <small>{user.role}</small>
        </div>
      </header>

      <section className="dashboard" id="dashboard">
        <div className="dashboard-header">
          <div>
            <p className="eyebrow">Welcome back</p>
            <h3>{user.name}</h3>
          </div>
          <div className="dashboard-actions">
            <span className="status-tag">{user.role} portal</span>
            <button type="button" className="secondary-button" onClick={signOut}>Sign out</button>
          </div>
        </div>

        {user.role === 'teacher' ? (
          <>
            <div className="stats-grid">
              {teacherStats.map((stat) => (
                <div key={stat.label} className="stat-card accent">
                  <span>{stat.label}</span>
                  <strong>{stat.value}</strong>
                </div>
              ))}
            </div>

            {renderLiveSession()}

            <div className="content-grid">
              <div className="panel">
                <h4>Teacher profile</h4>
                <div className="teacher-profile-card">
                  <div className="teacher-avatar">{user.name.slice(0, 2).toUpperCase()}</div>
                  <div>
                    <strong>{user.name}</strong>
                    <p>Mathematics instructor</p>
                  </div>
                  <span className="verified-badge">Verified</span>
                </div>

                <div className="teacher-meta-grid">
                  <div>
                    <span>Specialty</span>
                    <strong>Board exam prep</strong>
                  </div>
                  <div>
                    <span>Response time</span>
                    <strong>2 hours</strong>
                  </div>
                  <div>
                    <span>Students this month</span>
                    <strong>{Math.max(teacherBookings.length * 6, 24)}</strong>
                  </div>
                  <div>
                    <span>Availability</span>
                    <strong>Mon-Fri</strong>
                  </div>
                </div>
              </div>

              <div className="panel">
                <h4>Session queue</h4>
                <div className="booking-list">
                  {(teacherBookings.length ? teacherBookings : database?.bookings ?? []).slice(0, 4).map((booking) => (
                    <div key={booking.id} className="booking-item">
                      <div>
                        <strong>{booking.studentName}</strong>
                        <p>{booking.subject}</p>
                      </div>
                      <div className="booking-meta">
                        <span>{booking.date}</span>
                        <span>{booking.time}</span>
                        <em>{booking.status}</em>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bottom-grid">
              <div className="panel" id="features">
                <h4>Teaching resources</h4>
                <ul className="feature-list">
                  <li>Upload lesson plans and worksheets</li>
                  <li>Track student progress and milestones</li>
                  <li>Share parent updates with consent</li>
                  <li>Review moderation alerts</li>
                </ul>
              </div>

              <div className="panel" id="safety">
                <h4>Safety checklist</h4>
                <ul className="feature-list">
                  {safetyChecklist.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="panel report-panel">
                <h4>Quick update</h4>
                <form onSubmit={handleTeacherUpdate}>
                  <textarea
                    rows={4}
                    value={teacherUpdate}
                    onChange={(event) => setTeacherUpdate(event.target.value)}
                    placeholder="Share a teaching update with parents or students..."
                  />
                  <button type="submit" className="primary-button full">Publish update</button>
                </form>
              </div>
            </div>
          </>
        ) : user.role === 'parent' ? (
          <>
            {renderParentDashboard()}
            {renderLiveSession()}
          </>
        ) : user.role === 'admin' ? (
          <>
            {renderAdminDashboard()}
            {renderLiveSession()}
          </>
        ) : (
          <>
            <div className="stats-grid">
              {studentStats.map((stat) => (
                <div key={stat.label} className="stat-card accent">
                  <span>{stat.label}</span>
                  <strong>{stat.value}</strong>
                </div>
              ))}
            </div>

            {renderLiveSession()}

            <div className="content-grid">
              <div className="panel form-panel">
                <h4>Book a learning session</h4>
                <form onSubmit={handleBooking}>
                  <label>
                    Teacher
                    <select value={teacherId} onChange={(event) => setTeacherId(event.target.value)}>
                      {teacherProfiles.map((teacher) => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.name} &middot; {teacher.subject}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Session note
                    <input value={bookingNote} onChange={(event) => setBookingNote(event.target.value)} />
                  </label>

                  <div className="split-grid">
                    <label>
                      Date
                      <input type="date" value={sessionDate} onChange={(event) => setSessionDate(event.target.value)} />
                    </label>
                    <label>
                      Time
                      <input value={sessionTime} onChange={(event) => setSessionTime(event.target.value)} />
                    </label>
                  </div>

                  <button type="submit" className="primary-button full">Confirm booking</button>
                </form>
              </div>

              <div className="panel">
                <h4>Upcoming schedule</h4>
                <div className="booking-list">
                  {(studentBookings.length ? studentBookings : database?.bookings ?? []).slice(0, 5).map((booking) => (
                    <div key={booking.id} className="booking-item">
                      <div>
                        <strong>{booking.teacherName}</strong>
                        <p>{booking.subject}</p>
                      </div>
                      <div className="booking-meta">
                        <span>{booking.date}</span>
                        <span>{booking.time}</span>
                        <em>{booking.status}</em>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bottom-grid">
              <div className="panel" id="features">
                <h4>Platform features</h4>
                <ul className="feature-list">
                  <li>Separate student and teacher onboarding</li>
                  <li>Parent consent tracking and review</li>
                  <li>Verified teacher profiles and trust checks</li>
                  <li>Admin reporting and platform oversight</li>
                </ul>
              </div>

              <div className="panel" id="safety">
                <h4>Safety checklist</h4>
                <ul className="feature-list">
                  {safetyChecklist.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="panel report-panel">
                <h4>Trust &amp; Safety report</h4>
                <form onSubmit={handleReport}>
                  <textarea
                    rows={4}
                    value={reportText}
                    onChange={(event) => setReportText(event.target.value)}
                    placeholder="Describe the issue, concern, or suspicious activity..."
                  />
                  <button type="submit" className="secondary-button full">Submit report</button>
                </form>
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
