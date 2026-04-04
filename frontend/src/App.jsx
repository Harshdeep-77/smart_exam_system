import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Camera, AlertTriangle, Shield, LoaderCircle, BookOpen, Clock,
  ChevronRight, Lock, Mail, LogOut, LayoutDashboard, FileText,
  BarChart3, Settings, HelpCircle, Users, Award, CheckCircle,
} from "lucide-react";
import axios from "axios";
import "./index.css";

const EXAMS = [
  {
    id: "math-101",
    title: "Mathematics",
    description: "Advanced Calculus and Linear Algebra final examination.",
    duration: "120 min",
    questions: 50,
    icon: <BookOpen size={22} />,
  },
  {
    id: "sci-202",
    title: "Science",
    description: "Modern Physics and Quantum Mechanics principles.",
    duration: "90 min",
    questions: 40,
    icon: <Award size={22} />,
  },
  {
    id: "prog-303",
    title: "Programming",
    description: "Data Structures, Algorithms and System Design.",
    duration: "180 min",
    questions: 60,
    icon: <FileText size={22} />,
  },
];

export default function App() {
  /* -------- State -------- */
  const [view, setView] = useState("login");
  const [tab, setTab] = useState("dashboard");
  const [user, setUser] = useState(null);
  const [selectedExam, setSelectedExam] = useState(null);

  // Login
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [loading, setLoading] = useState(false);

  // Camera / proctoring
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [status, setStatus] = useState("idle");
  const [personCount, setPersonCount] = useState(0);
  const [isAlert, setIsAlert] = useState(false);
  const [camErr, setCamErr] = useState("");
  const [answer, setAnswer] = useState(null);
  const [violations, setViolations] = useState([]);
  const [phoneCount, setPhoneCount] = useState(0);
  const [bookCount, setBookCount] = useState(0);

  /* -------- Camera helpers -------- */
  const startCamera = async () => {
    try {
      const ms = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: false,
      });
      setStream(ms);
      if (videoRef.current) videoRef.current.srcObject = ms;
      setCamErr("");
      setStatus("scanning");
    } catch {
      setCamErr("Camera access denied — please allow permission.");
      setStatus("idle");
    }
  };

  const stopCamera = () => {
    if (!stream) return;
    stream.getTracks().forEach((t) => t.stop());
    setStream(null);
    if (videoRef.current) videoRef.current.srcObject = null;
    setStatus("idle");
    setPersonCount(0);
    setIsAlert(false);
  };

  /* -------- Auth -------- */
  const doLogin = (e) => {
    e.preventDefault();
    setLoginErr("");
    setLoading(true);
    setTimeout(() => {
      if (email === "admin@example.com" && password === "password123") {
        setUser({ name: "Admin User", email, role: "Candidate" });
        setView("dashboard");
      } else {
        setLoginErr("Invalid credentials — try admin@example.com / password123");
      }
      setLoading(false);
    }, 800);
  };

  const doLogout = () => {
    stopCamera();
    setUser(null);
    setView("login");
  };

  /* -------- Exam actions -------- */
  const startExam = async () => {
    if (!selectedExam) return;
    setView("exam");
    await startCamera();
  };

  const endExam = () => {
    stopCamera();
    setView("dashboard");
    setSelectedExam(null);
    setAnswer(null);
  };

  /* -------- Proctoring loop -------- */
  const capture = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !stream) return;
    const v = videoRef.current;
    const c = canvasRef.current;
    const ctx = c.getContext("2d");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    ctx.drawImage(v, 0, 0, c.width, c.height);
    c.toBlob(
      async (blob) => {
        if (!blob) return;
        const fd = new FormData();
        fd.append("file", blob, "frame.jpg");
        try {
          const { data } = await axios.post("http://127.0.0.1:8000/detect", fd, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          if (data.success) {
            setPersonCount(data.person_count);
            setPhoneCount(data.phone_count || 0);
            setBookCount(data.book_count || 0);
            setViolations(data.violations || []);
            const bad = data.alert || data.person_count === 0;
            setIsAlert(bad);
            setStatus(bad ? "alert" : "scanning");
          }
        } catch {}
      },
      "image/jpeg",
      0.6,
    );
  }, [stream]);

  useEffect(() => {
    if (view !== "exam" || !stream || status === "idle") return;
    capture();
    const id = setInterval(capture, 2000);
    return () => clearInterval(id);
  }, [stream, status, view, capture]);

  useEffect(() => {
    if (view === "exam" && videoRef.current && stream && videoRef.current.srcObject !== stream) {
      videoRef.current.srcObject = stream;
    }
  }, [view, stream]);

  /* ================================================================
     RENDER — LOGIN
     ================================================================ */
  if (view === "login") {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-logo"><Shield size={26} /></div>
          <h1>Welcome to ProctorAI</h1>
          <p className="subtitle">Sign in to your examination portal</p>

          <form className="login-form" onSubmit={doLogin}>
            <div className="field">
              <label>Email</label>
              <div className="field-input">
                <input
                  type="email"
                  placeholder="admin@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Mail size={18} />
              </div>
            </div>

            <div className="field">
              <label>Password</label>
              <div className="field-input">
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Lock size={18} />
              </div>
            </div>

            {loginErr && (
              <div className="error-box">
                <AlertTriangle size={16} />
                {loginErr}
              </div>
            )}

            <button type="submit" className="btn-blue" disabled={loading}>
              {loading ? <LoaderCircle className="spinner" size={20} /> : <>Sign In <ChevronRight size={18} /></>}
            </button>
          </form>
        </div>
      </div>
    );
  }

  /* ================================================================
     RENDER — EXAM SESSION
     ================================================================ */
  if (view === "exam") {
    const ex = selectedExam || EXAMS[0];
    return (
      <div className="exam-session">
        <header className="exam-topbar">
          <div className="brand"><Shield size={20} /> Secure Exam Session</div>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <span className="live-badge">Live Proctoring</span>
            <button className="btn-outline" onClick={endExam}>End Session</button>
          </div>
        </header>

        <canvas ref={canvasRef} style={{ display: "none" }} />

        {!stream ? (
          <div style={{ display: "grid", placeItems: "center", height: "60vh" }}>
            <div style={{ textAlign: "center", color: "var(--text-3)" }}>
              <Camera size={48} style={{ opacity: .25, marginBottom: "1rem" }} />
              <p>{camErr || "Initialising secure environment…"}</p>
            </div>
          </div>
        ) : (
          <div className="exam-body">
            {/* Question */}
            <div className="question-panel">
              <div className="q-bar">
                <span className="subject">{ex.title}</span>
                <span className="timer"><Clock size={14} /> 01:59:42 remaining</span>
              </div>
              <h2>Question 1 of {ex.questions}</h2>
              <p className="q-text">
                {ex.id === "prog-303"
                  ? "Which sorting algorithm has optimal average-case time complexity but degrades when the input is already sorted?"
                  : `Evaluate the core principles of ${ex.title} and select the most accurate statement.`}
              </p>
              {["QuickSort — O(n log n) avg", "Merge Sort — O(n log n) worst", "Bubble Sort — O(n²)", "Heap Sort — O(n log n)"].map((o, i) => (
                <label className="option" key={i}>
                  <input type="radio" name="q" checked={answer === i} onChange={() => setAnswer(i)} />
                  <span>{o}</span>
                </label>
              ))}
              <div style={{ marginTop: "1.5rem", display: "flex", justifyContent: "flex-end" }}>
                <button className="btn-blue" style={{ width: "auto", padding: ".75rem 2rem" }}>Save & Next</button>
              </div>
            </div>

            {/* Proctor */}
            <div className="proctor-panel">
              <div className="cam-feed">
                <video ref={videoRef} autoPlay playsInline muted />
                <div className="cam-overlay">
                  <span className={`cam-badge ${status === "alert" ? "alert" : ""}`}>
                    {status === "scanning" ? "Monitoring" : "Violation"}
                  </span>
                </div>
              </div>
              <div className="metric-row">
                <div className="metric-box">
                  <div className="m-label">Faces</div>
                  <div className={`m-value ${isAlert ? "warn" : "ok"}`}>{personCount}</div>
                </div>
                <div className="metric-box">
                  <div className="m-label">Phones</div>
                  <div className={`m-value ${phoneCount > 0 ? "warn" : "ok"}`}>{phoneCount}</div>
                </div>
              </div>
              <div className="metric-row">
                <div className="metric-box">
                  <div className="m-label">Books</div>
                  <div className={`m-value ${bookCount > 0 ? "warn" : "ok"}`}>{bookCount}</div>
                </div>
                <div className="metric-box">
                  <div className="m-label">Feed</div>
                  <div className="status-dot">Active</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Violation modal */}
        {stream && isAlert && (
          <div className="modal-bg">
            <div className="modal-box">
              <div className="modal-icon"><AlertTriangle size={32} /></div>
              <h2>Security Violation</h2>
              {violations.length > 0 ? (
                <ul style={{ textAlign: "left", margin: 0, paddingLeft: "1.25rem", color: "var(--text-2)", fontSize: ".9rem", lineHeight: 1.8 }}>
                  {violations.map((v, i) => <li key={i}>{v}</li>)}
                </ul>
              ) : (
                <p>
                  {personCount === 0
                    ? "Your face is not visible. Please look at the camera."
                    : `${personCount} people detected — only 1 is allowed.`}
                </p>
              )}
              <button className="modal-btn" onClick={() => setIsAlert(false)}>I Understand</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ================================================================
     RENDER — DASHBOARD
     ================================================================ */
  const renderTabContent = () => {
    if (tab !== "dashboard") {
      return (
        <div className="empty-state">
          <FileText size={56} />
          <h3>{tab.charAt(0).toUpperCase() + tab.slice(1)}</h3>
          <p>This section is coming soon.</p>
        </div>
      );
    }

    return (
      <>
        <h1 className="page-title">Welcome back, {user?.name?.split(" ")[0]} 👋</h1>
        <p className="page-desc">Here's an overview of your upcoming examinations.</p>

        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-label">Scheduled</div>
            <div className="stat-value blue">{EXAMS.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Completed</div>
            <div className="stat-value green">0</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Questions</div>
            <div className="stat-value">{EXAMS.reduce((s, e) => s + e.questions, 0)}</div>
          </div>
        </div>

        <h2 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: ".75rem" }}>Available Examinations</h2>

        <div className="card-grid">
          {EXAMS.map((ex) => (
            <div
              key={ex.id}
              className={`exam-card ${selectedExam?.id === ex.id ? "active" : ""}`}
              onClick={() => setSelectedExam(ex)}
            >
              <div className="card-icon">{ex.icon}</div>
              <h3>{ex.title}</h3>
              <p className="card-desc">{ex.description}</p>
              <div className="card-footer">
                <span className="card-tag"><Clock size={13} /> {ex.duration}</span>
                <span className="card-tag"><FileText size={13} /> {ex.questions} Qs</span>
              </div>
            </div>
          ))}
        </div>

        {selectedExam && (
          <div className="fab">
            <button className="btn-blue" onClick={startExam}>
              Launch {selectedExam.title} Exam <ChevronRight size={20} />
            </button>
          </div>
        )}
      </>
    );
  };

  return (
    <div className="shell">
      {/* === Sidebar === */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="logo-icon"><Shield size={18} /></div>
          <span>ProctorAI</span>
        </div>

        <div className="nav-section-label">Main</div>

        <div className={`nav-link ${tab === "dashboard" ? "active" : ""}`} onClick={() => setTab("dashboard")}>
          <LayoutDashboard size={18} /> Dashboard
          <span className="badge">{EXAMS.length}</span>
        </div>
        <div className={`nav-link ${tab === "exams" ? "active" : ""}`} onClick={() => setTab("exams")}>
          <FileText size={18} /> My Exams
        </div>
        <div className={`nav-link ${tab === "results" ? "active" : ""}`} onClick={() => setTab("results")}>
          <BarChart3 size={18} /> Results
        </div>

        <div className="nav-section-label">Account</div>

        <div className={`nav-link ${tab === "settings" ? "active" : ""}`} onClick={() => setTab("settings")}>
          <Settings size={18} /> Settings
        </div>

        <div className="sidebar-footer">
          <div className="nav-link" onClick={() => {}}>
            <HelpCircle size={18} /> Help Center
          </div>
        </div>
      </aside>

      {/* === Main === */}
      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            Pages / <span className="current">{tab.charAt(0).toUpperCase() + tab.slice(1)}</span>
          </div>
          <div className="topbar-right">
            <div className="user-pill">
              <div className="user-avatar">{user?.name?.charAt(0)}</div>
              <div className="user-meta">
                <div className="name">{user?.name}</div>
                <div className="role">{user?.role}</div>
              </div>
            </div>
            <div className="logout-icon" onClick={doLogout} title="Logout">
              <LogOut size={18} />
            </div>
          </div>
        </header>

        <div className="page">{renderTabContent()}</div>
      </div>
    </div>
  );
}
