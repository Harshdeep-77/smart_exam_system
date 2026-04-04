from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
import cv2
from ultralytics import YOLO

# Create FastAPI app
app = FastAPI(title="Smart Exam Proctor API")

# Enable CORS (for frontend)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # change in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load YOLO model (only once at startup)
model = YOLO("yolov8n.pt")

# COCO class IDs we care about
WATCHED_CLASSES = {
    0:  "person",
    67: "cell phone",
    63: "laptop",
    73: "book",
}


@app.get("/fetch")
def home():
    return {"message": "Smart Exam Proctor API is running 🚀"}


@app.post("/detect")
async def detect(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        np_arr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        results = model(img, verbose=False)

        # Counters
        person_count = 0
        phone_count = 0
        laptop_count = 0
        book_count = 0

        boxes = []

        for r in results:
            for box in r.boxes:
                cls = int(box.cls[0])
                conf = float(box.conf[0])

                if cls not in WATCHED_CLASSES:
                    continue

                label = WATCHED_CLASSES[cls]
                x1, y1, x2, y2 = map(int, box.xyxy[0])

                if label == "person":
                    person_count += 1
                elif label == "cell phone":
                    phone_count += 1
                elif label == "laptop":
                    laptop_count += 1
                elif label == "book":
                    book_count += 1

                boxes.append({
                    "label": label,
                    "confidence": round(conf, 2),
                    "box": [x1, y1, x2, y2],
                })

        # Build list of violation reasons
        violations = []
        if person_count > 1:
            violations.append(f"{person_count} people detected (only 1 allowed)")
        if person_count == 0:
            violations.append("No face visible — candidate missing")
        if phone_count > 0:
            violations.append(f"Mobile phone detected ({phone_count})")
        if book_count > 0:
            violations.append(f"Book / notes detected ({book_count})")
        if laptop_count > 0:
            violations.append(f"Laptop / extra screen detected ({laptop_count})")

        is_alert = len(violations) > 0

        return {
            "success": True,
            "person_count": person_count,
            "phone_count": phone_count,
            "laptop_count": laptop_count,
            "book_count": book_count,
            "alert": is_alert,
            "violations": violations,
            "alert_reason": " | ".join(violations) if is_alert else None,
            "boxes": boxes,
        }

    except Exception as e:
        return {
            "success": False,
            "error": str(e),
        }