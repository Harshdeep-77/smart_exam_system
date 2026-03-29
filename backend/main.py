from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
import cv2
from ultralytics import YOLO

# Create FastAPI app
app = FastAPI(title="Person Detection API 🚀")

# Enable CORS (for frontend)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # change in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load YOLO model (only once)
model = YOLO("yolov8n.pt")


@app.get("/")
def home():
    return {"message": "Backend is running 🚀"}


@app.post("/detect")
async def detect(file: UploadFile = File(...)):
    try:
        # Read image
        contents = await file.read()

        # Convert bytes → image
        np_arr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        # Run detection
        results = model(img)

        person_count = 0
        boxes = []

        # Loop through detections
        for r in results:
            for box in r.boxes:
                cls = int(box.cls[0])

                # Class 0 = person
                if cls == 0:
                    person_count += 1

                    # Get bounding box
                    x1, y1, x2, y2 = map(int, box.xyxy[0])
                    boxes.append([x1, y1, x2, y2])

        return {
            "success": True,
            "person_count": person_count,
            "alert": person_count > 1,
            "boxes": boxes
        }

    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }