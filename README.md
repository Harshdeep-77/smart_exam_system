# Smart Exam System 🚀

A cutting-edge, AI-powered online examination platform designed to ensure academic integrity using real-time face detection.

## 🌟 Key Features

- **Personalized Student Dashboard**: Clean interface to select from available exams (Mathematics, Science, Programming).
- **Automated AI Proctoring**: 
    - Real-time person detection using **YOLOv8**.
    - **Interval Monitoring**: Continually captures and scans the student's camera feed every **2 seconds**.
    - **Smart Alerts**: Instantly triggers a blocking full-screen warning popup if the AI detects more than one person or if the student's face is no longer visible.
- **Modern User Experience**: A premium "Glassmorphic" dark-themed design built for focus and clarity.
- **Fast & Responsive**: Optimized backend-frontend communication with low-latency image processing.

---

## 🛠️ Tech Stack

- **Frontend**: [React](https://react.dev/), [Vite](https://vitejs.dev/), [Lucide React](https://lucide.dev/), [Axios](https://axios-http.com/), Vanilla CSS.
- **Backend**: [Python](https://www.python.org/), [FastAPI](https://fastapi.tiangolo.com/), [YOLOv8](https://docs.ultralytics.com/), [OpenCV](https://opencv.org/), [NumPy](https://numpy.org/).

---

## 🚀 Getting Started

Follow these steps to set up and run the project locally.

### 1. Backend Setup (AI Engine)

Ensure you have **Python 3.8+** installed.

1.  Navigate to the `backend` folder:
    ```bash
    cd backend
    ```
2.  Create and activate a virtual environment (recommended):
    ```bash
    python -m venv venv
    # Windows
    venv\Scripts\activate
    # macOS/Linux
    source venv/bin/activate
    ```
3.  Install necessary dependencies:
    ```bash
    pip install -r requirements.txt
    ```
4.  Run the FastAPI server:
    ```bash
    uvicorn main:app --reload
    ```
    *The API will be live at `http://127.0.0.1:8000`.*

### 2. Frontend Setup (React App)

Ensure you have **Node.js** (v18+) and **npm** installed.

1.  Navigate to the `frontend` folder:
    ```bash
    cd frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```
    *The application will open at `http://localhost:5173`.*

---

## 📝 Usage Guide

1.  Open the application in your browser.
2.  You will land on the **Subject Selection** dashboard.
3.  Select your desired exam and click **Start Secure Exam**.
4.  Allow camera permissions in your browser.
5.  Proceed with the test—the system will monitor you every 2 seconds to ensure a secure environment!

---

## 📂 Project Structure

```text
Smart_exam_systsem/
├── backend/            # FastAPI + YOLO Detection AI
│   ├── main.py         # Entry point for backend
│   ├── requirements.txt # Python dependencies
│   └── yolov8n.pt      # Pre-trained YOLOv8 weights
├── frontend/           # Vite + React User Interface
│   ├── src/            # Application logic & styles
│   ├── package.json    # Frontend dependencies
│   └── index.html      # Application entry point
└── README.md           # Project documentation (You are here!)
```

---

*Made with ❤️ for academic integrity.*
