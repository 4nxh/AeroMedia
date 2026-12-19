import { useEffect, useRef, useState, useCallback } from "react";
import { FilesetResolver, GestureRecognizer } from "@mediapipe/tasks-vision";

export type GestureType =
  | "Open Palm"
  | "Closed Fist"
  | "Pinch"
  | "Peace Sign"
  | "Pointing"
  | "No Hand";

interface HandGestureResult {
  gesture: GestureType;
  landmarks: { x: number; y: number; z: number }[] | null;
  isDetecting: boolean;
  isLoading: boolean;
  error: string | null;
  fps: number;
  pinchDistance: number;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  cameraOn: boolean;
}

// MediaPipe Tasks Gesture Recognizer: Google's trained gesture model.
// It classifies Open_Palm, Closed_Fist, Pointing_Up and Victory directly,
// which is far more accurate than hand-written finger angle rules.
// Pinch is not a built-in class, so it is measured from the landmarks
// the same model returns.
const WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";

const CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
];

const CATEGORY_MAP: Record<string, GestureType> = {
  Open_Palm: "Open Palm",
  Closed_Fist: "Closed Fist",
  Pointing_Up: "Pointing",
  Victory: "Peace Sign",
};

export const useHandGesture = (
  videoRef: React.RefObject<HTMLVideoElement>,
  canvasRef: React.RefObject<HTMLCanvasElement>
): HandGestureResult => {
  const [gesture, setGesture] = useState<GestureType>("No Hand");
  const [landmarks, setLandmarks] = useState<HandGestureResult["landmarks"]>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const [pinchDistance, setPinchDistance] = useState(0.5);
  const [cameraOn, setCameraOn] = useState(false);

  const recognizerRef = useRef<GestureRecognizer | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const lastVideoTimeRef = useRef(-1);
  const frameCountRef = useRef(0);
  const lastFpsUpdateRef = useRef(Date.now());
  // Require a gesture to hold for a few frames before it counts,
  // which removes single-frame misreads.
  const candidateRef = useRef<{ gesture: GestureType; frames: number }>({
    gesture: "No Hand",
    frames: 0,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(WASM_URL);
        const recognizer = await GestureRecognizer.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
          runningMode: "VIDEO",
          numHands: 1,
          minHandDetectionConfidence: 0.6,
          minHandPresenceConfidence: 0.6,
          minTrackingConfidence: 0.6,
        });
        if (cancelled) { recognizer.close(); return; }
        recognizerRef.current = recognizer;
        setIsLoading(false);
      } catch (err) {
        console.error("Failed to load gesture recognizer:", err);
        if (!cancelled) {
          setError("Hand tracking failed to load. Check your connection and refresh.");
          setIsLoading(false);
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const draw = useCallback((points: { x: number; y: number }[] | null, active: GestureType) => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !video) return;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!points) return;
    ctx.strokeStyle = "rgba(138, 180, 248, 0.8)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (const [a, b] of CONNECTIONS) {
      ctx.beginPath();
      ctx.moveTo(points[a].x * canvas.width, points[a].y * canvas.height);
      ctx.lineTo(points[b].x * canvas.width, points[b].y * canvas.height);
      ctx.stroke();
    }
    if (active === "Pinch") {
      ctx.strokeStyle = "rgba(74, 222, 128, 0.9)";
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.moveTo(points[4].x * canvas.width, points[4].y * canvas.height);
      ctx.lineTo(points[8].x * canvas.width, points[8].y * canvas.height);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    points.forEach((p, i) => {
      const tip = [4, 8, 12, 16, 20].includes(i);
      ctx.beginPath();
      ctx.arc(p.x * canvas.width, p.y * canvas.height, 6, 0, 2 * Math.PI);
      ctx.fillStyle = tip ? "rgba(167, 139, 250, 1)" : i === 0 ? "rgba(74, 222, 128, 1)" : "rgba(138, 180, 248, 1)";
      ctx.fill();
    });
  }, [canvasRef, videoRef]);

  const pump = useCallback(() => {
    const video = videoRef.current;
    const recognizer = recognizerRef.current;
    if (!streamRef.current || !video) return;
    if (recognizer && video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
      lastVideoTimeRef.current = video.currentTime;
      frameCountRef.current++;
      const now = Date.now();
      if (now - lastFpsUpdateRef.current >= 1000) {
        setFps(frameCountRef.current);
        frameCountRef.current = 0;
        lastFpsUpdateRef.current = now;
      }
      try {
        const result = recognizer.recognizeForVideo(video, now);
        const points = result.landmarks?.[0] ?? null;
        const top = result.gestures?.[0]?.[0];
        let detected: GestureType = "No Hand";
        if (points) {
          // Pinch: thumb tip near index tip, measured relative to hand
          // size so it works near or far from the camera.
          const handSize = Math.hypot(points[0].x - points[9].x, points[0].y - points[9].y) || 0.2;
          const gap = Math.hypot(points[4].x - points[8].x, points[4].y - points[8].y);
          const ratio = gap / handSize;
          setPinchDistance(Math.min(1, Math.max(0, (ratio - 0.15) / 0.85)));
          const ringDown = points[16].y > points[14].y;
          const pinkyDown = points[20].y > points[18].y;
          if (ratio < 0.55 && ringDown && pinkyDown) detected = "Pinch";
          else if (top && top.score >= 0.55 && CATEGORY_MAP[top.categoryName]) {
            detected = CATEGORY_MAP[top.categoryName];
          }
        }
        // Stability filter: same gesture for 3 frames in a row.
        if (candidateRef.current.gesture === detected) candidateRef.current.frames++;
        else candidateRef.current = { gesture: detected, frames: 1 };
        if (candidateRef.current.frames >= 3 || detected === "Pinch") {
          setGesture(detected);
        }
        setLandmarks(points);
        setIsDetecting(!!points);
        draw(points, detected);
      } catch {
        // Dropped frame, keep going.
      }
    }
    rafRef.current = requestAnimationFrame(pump);
  }, [draw, videoRef]);

  const startCamera = useCallback(async () => {
    const video = videoRef.current;
    if (!video) { setError("Camera view is not ready yet"); return; }
    if (!recognizerRef.current) {
      setError("Hand tracking is still loading, try again in a moment");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      video.srcObject = stream;
      await video.play();
      setError(null);
      setCameraOn(true);
      pump();
    } catch (err: any) {
      console.error("Failed to start camera:", err);
      if (err?.name === "NotAllowedError") setError("Camera permission was blocked. Allow camera access in the address bar, then press Enable camera.");
      else if (err?.name === "NotFoundError") setError("No camera was found on this device.");
      else if (err?.name === "NotReadableError") setError("Your camera is busy in another app. Close it there, then press Enable camera.");
      else setError("Could not start the camera. Check permissions and press Enable camera.");
      setCameraOn(false);
    }
  }, [pump, videoRef]);

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
    setIsDetecting(false);
    setGesture("No Hand");
    setLandmarks(null);
  }, []);

  return {
    gesture,
    landmarks,
    isDetecting,
    isLoading,
    error,
    fps,
    pinchDistance,
    startCamera,
    stopCamera,
    cameraOn,
  };
};
