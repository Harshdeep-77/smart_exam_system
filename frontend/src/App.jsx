import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Camera, AlertTriangle, CheckCircle, Shield, LoaderCircle, BookOpen, Clock, Fingerprint, ChevronRight } from 'lucide-react';
import axios from 'axios';
import './index.css';

const EXAMS = [
  {
    id: 'math-101',
    title: 'Mathematics',
    description: 'Advanced Calculus and Linear Algebra final examination.',
    duration: '120 mins',
    questions: 50,
    icon: <BookOpen size={24} />
  },
  {
    id: 'sci-202',
    title: 'Science',
    description: 'Modern Physics and Quantum Mechanics principles.',
    duration: '90 mins',
    questions: 40,
    icon: <LoaderCircle size={24} />
  },
  {
    id: 'prog-303',
    title: 'Programming',
    description: 'Data Structures, Algorithms and System Design.',
    duration: '180 mins',
    questions: 60,
    icon: <Shield size={24} />
  }
];

function App() {
  // Navigation State
  const [currentView, setCurrentView] = useState('dashboard'); // 'dashboard' | 'exam'
  const [selectedExam, setSelectedExam] = useState(null);

  // Camera & Backend State
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [status, setStatus] = useState('idle'); // idle, scanning, alert
  const [personCount, setPersonCount] = useState(0);
  const [isAlert, setIsAlert] = useState(false);
  const [cameraError, setCameraError] = useState('');
  
  // Dummy Question State (for Exam View)
  const [selectedOption, setSelectedOption] = useState(null);

  // Setup Camera
  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 1280, height: 720 }, 
        audio: false 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setCameraError('');
      setStatus('scanning');
    } catch (err) {
      console.error("Camera access denied or unavailable:", err);
      setCameraError('Please allow camera access to start the exam.');
      setStatus('idle');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setStatus('idle');
      setPersonCount(0);
      setIsAlert(false);
    }
  };

  // Switch to Exam View and start camera
  const handleStartExam = async () => {
    if (!selectedExam) return;
    setCurrentView('exam');
    await startCamera();
  };

  const handleEndExam = () => {
    stopCamera();
    setCurrentView('dashboard');
    setSelectedExam(null);
    setSelectedOption(null);
  };

  // Capture frame and send to backend
  const captureAndSend = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !stream) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame to canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert canvas to blob
    canvas.toBlob(async (blob) => {
      if (!blob) return;

      const formData = new FormData();
      formData.append('file', blob, 'frame.jpg');

      try {
        // Post to FastAPI backend running locally
        const response = await axios.post('http://127.0.0.1:8000/detect', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        const { success, person_count, alert } = response.data;
        
        if (success) {
          setPersonCount(person_count);
          setIsAlert(alert || person_count === 0);
          setStatus(alert || person_count === 0 ? 'alert' : 'scanning');
        }
      } catch (error) {
        console.error("Error communicating with backend:", error);
      }
    }, 'image/jpeg', 0.6);
  }, [stream]);

  // Set interval for capture only during active exam
  useEffect(() => {
    let intervalId;
    if (currentView === 'exam' && stream && status !== 'idle') {
      captureAndSend(); // First capture immediately
      intervalId = setInterval(captureAndSend, 2000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [stream, status, currentView, captureAndSend]);

  // Handle re-attaching stream to videoRef if component re-renders
  useEffect(() => {
    if (currentView === 'exam' && videoRef.current && stream) {
        if (videoRef.current.srcObject !== stream) {
            videoRef.current.srcObject = stream;
        }
    }
  }, [currentView, stream]);

  // --- RENDERING VIEWS ---

  const renderDashboard = () => (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Select Subject</h1>
        <p>Choose your scheduled examination below to begin the secure session.</p>
      </div>

      <div className="exam-grid">
        {EXAMS.map((exam) => {
          const isSelected = selectedExam?.id === exam.id;
          return (
            <div 
              key={exam.id} 
              className={`exam-card ${isSelected ? 'selected' : ''}`}
              onClick={() => setSelectedExam(exam)}
            >
              <div className="icon-header">
                {exam.icon}
              </div>
              <h3>{exam.title} Exam</h3>
              <p>{exam.description}</p>
              
              <div className="exam-meta">
                <div className="meta-item">
                  <Clock size={14} />
                  <span>{exam.duration}</span>
                </div>
                <div className="meta-item">
                  <BookOpen size={14} />
                  <span>{exam.questions} Questions</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selectedExam && (
        <div className="action-bar">
          <button className="btn btn-primary" onClick={handleStartExam} style={{ padding: '1rem 2rem', fontSize: '1.1rem' }}>
            <Fingerprint size={20} />
            Start Secure Exam
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  );

  const renderExamLayout = () => {
    const examData = selectedExam || EXAMS[0]; // fallback
    
    return (
      <main className="main-container" style={{ padding: '2rem 1rem' }}>
        {/* Hidden Canvas for extracting frames */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />

        {!stream ? (
           <div className="video-wrapper">
             <div style={{ color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                <Camera size={64} style={{ opacity: 0.2 }} />
                <p>{cameraError || 'Initializing Secure Environment and Camera...'}</p>
             </div>
           </div>
        ) : (
          <div className="exam-layout">
            
            {/* Left Column: Dummy Question Paper */}
            <div className="question-paper-container">
              <div className="question-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem', borderBottom: '1px solid var(--border-panel)', paddingBottom: '1rem' }}>
                    <span style={{ color: 'var(--accent-primary)', fontWeight: '600'}}>{examData.title}</span>
                    <span style={{ color: 'var(--text-secondary)'}}>Time Remaining: 01:59:42</span>
                </div>

                <h2>Question 1 of {examData.questions}</h2>
                <p>
                  {examData.id === 'prog-303' 
                    ? "Which of the following sorting algorithms has the best average-case time complexity, but its worst-case scenario occurs when the array is already sorted?"
                    : `Please evaluate the primary principles introduced in the ${examData.title} core doctrine and select the most appropriate outcome.`
                  }
                </p>
                <div className="options-list">
                  {['Option A', 'Option B', 'Option C', 'Option D'].map((option, idx) => (
                    <label key={idx} className="option-item">
                      <input 
                        type="radio" 
                        name="answer" 
                        checked={selectedOption === idx}
                        onChange={() => setSelectedOption(idx)}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
                <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="btn btn-primary">Save & Next</button>
                </div>
              </div>
            </div>

            {/* Right Column: Camera & Metrics */}
            <div className="sidebar-container">
              <div className="video-wrapper" style={{ boxShadow: '0 10px 30px rgba(0,0,0,0.3)', borderRadius: '16px' }}>
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  muted 
                />
                <div className="video-overlay">
                    <div className={`status-badge ${status === 'alert' ? 'violation' : 'scanning'}`}>
                      {status === 'scanning' ? 'Live Monitoring' : 'Violation Detected'}
                    </div>
                </div>
              </div>

              <div className="metrics-panel glass-panel" style={{ flexWrap: 'wrap', padding: '1rem', gap: '1rem' }}>
                <div className="metric-card" style={{ padding: '0.75rem' }}>
                  <div className="label">
                    <CheckCircle size={14} /> Faces
                  </div>
                  <div className={`value ${isAlert ? 'warning' : 'normal'}`} style={{ fontSize: '1.5rem'}}>
                    {personCount}
                  </div>
                </div>
                <div className="metric-card" style={{ padding: '0.75rem' }}>
                  <div className="label">
                    <Camera size={14} /> Feed
                  </div>
                  <div className="value">
                    {status === 'scanning' ? (
                      <span style={{ fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
                        <LoaderCircle className="spinner" size={16} />
                        Syncing
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.9rem', color: 'var(--danger)' }}>Alert</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Overlay Alert */}
        {stream && isAlert && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-icon-container">
                <AlertTriangle className="icon" />
              </div>
              <h2>Security Violation Detected</h2>
              <p>
                {personCount === 0 
                  ? "We cannot detect your face. Please look directly at the camera and ensure lighting is adequate."
                  : `Multiple people (${personCount}) detected in the camera frame. Unauthorized persons must leave immediately.`
                }
              </p>
              <p style={{ fontSize: '0.85rem', color: 'var(--danger)', marginTop: '0.5rem' }}>
                Your exam session will be terminated if this persists.
              </p>
              <button className="btn btn-danger" style={{ marginTop: '1rem', width: '100%' }} onClick={() => setIsAlert(false)}>
                I Understand
              </button>
            </div>
          </div>
        )}
      </main>
    );
  };

  return (
    <>
      <header className="glass-header">
        <div className="brand">
          <Shield size={28} />
          <span>Smart Exam Monitor</span>
        </div>
        <div className="controls">
          {currentView === 'exam' && (
            <button className="btn btn-danger" onClick={handleEndExam}>
              End Exam
            </button>
          )}
        </div>
      </header>
      
      {currentView === 'dashboard' ? renderDashboard() : renderExamLayout()}
    </>
  );
}

export default App;
