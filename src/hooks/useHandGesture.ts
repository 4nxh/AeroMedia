import { useEffect, useRef, useState, useCallback } from "react";
import * as HandsModule from "@mediapipe/hands";
import type { Results, NormalizedLandmarkList } from "@mediapipe/hands";

// The MediaPipe bundle registers Hands on the global scope instead of
// exporting it as an ES module, so resolve it defensively.
const Hands: any = (HandsModule as any).Hands ?? (globalThis as any).Hands;
import { Camera } from "@mediapipe/camera_utils";

export type GestureType =
  | "Open Palm"
  | "Closed Fist"
  | "Pinch"
  | "Peace Sign"
  | "Pointing"
  | "No Hand";

interface HandGestureResult {
  gesture: GestureType;
  landmarks: NormalizedLandmarkList | null;
  isDetecting: boolean;
  isLoading: boolean;
  error: string | null;
  fps: number;
  pinchDistance: number; // 0-1 value for volume control
  startCamera: () => Promise<void>;
  cameraOn: boolean;
  stopCamera: () => void;
}

// Finger tip and pip (proximal interphalangeal) landmark indices
const FINGER_TIPS = [4, 8, 12, 16, 20]; // Thumb, Index, Middle, Ring, Pinky tips
const FINGER_PIPS = [2, 6, 10, 14, 18]; // Thumb, Index, Middle, Ring, Pinky pips
const FINGER_MCPS = [1, 5, 9, 13, 17]; // Metacarpophalangeal joints

// Calculate distance between two landmarks
const getDistance = (
  landmarks: NormalizedLandmarkList,
  idx1: number,
  idx2: number
): number => {
  const p1 = landmarks[idx1];
  const p2 = landmarks[idx2];
  return Math.sqrt(
    Math.pow(p1.x - p2.x, 2) +
    Math.pow(p1.y - p2.y, 2) +
    Math.pow((p1.z || 0) - (p2.z || 0), 2)
  );
};

// Check if a finger is extended (tip is above pip for fingers 1-4, special case for thumb)
const isFingerExtended = (
  landmarks: NormalizedLandmarkList,
  fingerIndex: number
): boolean => {
  const tipIdx = FINGER_TIPS[fingerIndex];
  const pipIdx = FINGER_PIPS[fingerIndex];

  if (fingerIndex === 0) {
    // Thumb: check if tip is to the side of mcp
    const mcpIdx = FINGER_MCPS[0];
    const tip = landmarks[tipIdx];
    const mcp = landmarks[mcpIdx];
    // Check horizontal distance - thumb extended if tip is far from palm
    return Math.abs(tip.x - mcp.x) > 0.1;
  }

  // For other fingers: tip should be above pip (lower y value means higher on screen)
  return landmarks[tipIdx].y < landmarks[pipIdx].y;
};

// Get count of extended fingers
const getExtendedFingers = (landmarks: NormalizedLandmarkList): boolean[] => {
  return [0, 1, 2, 3, 4].map((i) => isFingerExtended(landmarks, i));
};

// Detect pinch gesture - thumb and index finger close together
const detectPinch = (landmarks: NormalizedLandmarkList): { isPinching: boolean; distance: number } => {
  // Distance between thumb tip (4) and index tip (8)
  const pinchDist = getDistance(landmarks, 4, 8);

  // Normalize distance (typical range 0.02 - 0.25)
  // 0.02 = fully pinched, 0.25 = fully spread
  const normalizedDist = Math.min(1, Math.max(0, (pinchDist - 0.02) / 0.23));

  // Consider it a pinch gesture if thumb and index are the main active fingers
  const extended = getExtendedFingers(landmarks);
  const [thumb, index, middle, ring, pinky] = extended;

  // Pinch: thumb and index active, others mostly closed
  const isPinchGesture = thumb && index && !ring && !pinky;

  return {
    isPinching: isPinchGesture && pinchDist < 0.2,
    distance: normalizedDist
  };
};

// Classify gesture based on hand landmarks
const classifyGesture = (landmarks: NormalizedLandmarkList): { gesture: GestureType; pinchDistance: number } => {
  const extended = getExtendedFingers(landmarks);
  const [thumb, index, middle, ring, pinky] = extended;

  // Check for pinch first
  const pinchResult = detectPinch(landmarks);

  // Pinch first, before fist: when the pinch closes fully the fingers
  // fold and it looks like a fist, which used to pause the video.
  // Thumb and index tips close together with ring and pinky down is a
  // pinch at any angle, even if the thumb reads as not extended.
  const pinchGap = getDistance(landmarks, 4, 8);
  if (pinchGap < 0.18 && !ring && !pinky && !(index && middle)) {
    return {
      gesture: "Pinch",
      pinchDistance: pinchResult.distance
    };
  }

  // Open Palm: All fingers extended
  if (index && middle && ring && pinky) {
    return { gesture: "Open Palm", pinchDistance: pinchResult.distance };
  }

  // Closed Fist: No fingers extended
  if (!index && !middle && !ring && !pinky && !thumb) {
    return { gesture: "Closed Fist", pinchDistance: pinchResult.distance };
  }

  // Peace Sign: Only index and middle extended
  if (index && middle && !ring && !pinky) {
    return { gesture: "Peace Sign", pinchDistance: pinchResult.distance };
  }

  // Pointing: Only index extended (thumb can be in any position)
  if (index && !middle && !ring && !pinky) {
    return { gesture: "Pointing", pinchDistance: pinchResult.distance };
  }

  // Closed Fist: Only thumb extended
  if (!index && !middle && !ring && !pinky) {
    return { gesture: "Closed Fist", pinchDistance: pinchResult.distance };
  }

  // Default to Open Palm for other configurations
  return { gesture: "Open Palm", pinchDistance: pinchResult.distance };
};

export const useHandGesture = (
  videoRef: React.RefObject<HTMLVideoElement>,
  canvasRef: React.RefObject<HTMLCanvasElement>
): HandGestureResult => {
  const [gesture, setGesture] = useState<GestureType>("No Hand");
  const [landmarks, setLandmarks] = useState<NormalizedLandmarkList | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const [pinchDistance, setPinchDistance] = useState(0.5);

  const handsRef = useRef<any>(null);
  const cameraRef = useRef<Camera | null>(null);
  const frameCountRef = useRef(0);
  const lastFpsUpdateRef = useRef(Date.now());

  // Handle MediaPipe results
  const onResults = useCallback((results: Results) => {
    // Update FPS
    frameCountRef.current++;
    const now = Date.now();
    if (now - lastFpsUpdateRef.current >= 1000) {
      setFps(frameCountRef.current);
      frameCountRef.current = 0;
      lastFpsUpdateRef.current = now;
    }

    // Draw hand landmarks on canvas
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (canvas && ctx && videoRef.current) {
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const handLandmarks = results.multiHandLandmarks[0];
        setLandmarks(handLandmarks);
        setIsDetecting(true);

        // Classify gesture
        const { gesture: detectedGesture, pinchDistance: dist } = classifyGesture(handLandmarks);
        setGesture(detectedGesture);
        setPinchDistance(dist);

        // Draw connections (skeleton)
        const connections = [
          [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
          [0, 5], [5, 6], [6, 7], [7, 8], // Index
          [0, 9], [9, 10], [10, 11], [11, 12], // Middle
          [0, 13], [13, 14], [14, 15], [15, 16], // Ring
          [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
          [5, 9], [9, 13], [13, 17], // Palm
        ];

        ctx.strokeStyle = "rgba(138, 180, 248, 0.8)"; // Primary color
        ctx.lineWidth = 3;
        ctx.lineCap = "round";

        connections.forEach(([start, end]) => {
          const startPoint = handLandmarks[start];
          const endPoint = handLandmarks[end];

          ctx.beginPath();
          ctx.moveTo(startPoint.x * canvas.width, startPoint.y * canvas.height);
          ctx.lineTo(endPoint.x * canvas.width, endPoint.y * canvas.height);
          ctx.stroke();
        });

        // Draw pinch line between thumb and index when pinching
        if (detectedGesture === "Pinch") {
          const thumbTip = handLandmarks[4];
          const indexTip = handLandmarks[8];

          ctx.strokeStyle = "rgba(74, 222, 128, 0.9)"; // Green for pinch
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 4]);
          ctx.beginPath();
          ctx.moveTo(thumbTip.x * canvas.width, thumbTip.y * canvas.height);
          ctx.lineTo(indexTip.x * canvas.width, indexTip.y * canvas.height);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Draw landmarks (dots)
        handLandmarks.forEach((landmark, index) => {
          const x = landmark.x * canvas.width;
          const y = landmark.y * canvas.height;

          // Different colors for different parts
          let color = "rgba(138, 180, 248, 1)"; // Default: primary
          if (FINGER_TIPS.includes(index)) {
            color = "rgba(167, 139, 250, 1)"; // Accent: purple for tips
          } else if (index === 0) {
            color = "rgba(74, 222, 128, 1)"; // Success: green for wrist
          }

          // Highlight thumb and index tips during pinch
          if (detectedGesture === "Pinch" && (index === 4 || index === 8)) {
            color = "rgba(74, 222, 128, 1)"; // Green for pinch points
          }

          ctx.beginPath();
          ctx.arc(x, y, 6, 0, 2 * Math.PI);
          ctx.fillStyle = color;
          ctx.fill();

          // Add glow effect
          ctx.shadowColor = color;
          ctx.shadowBlur = 10;
          ctx.fill();
          ctx.shadowBlur = 0;
        });
      } else {
        setLandmarks(null);
        setIsDetecting(false);
        setGesture("No Hand");
      }
    }
  }, [canvasRef, videoRef]);

  // Initialize MediaPipe Hands
  useEffect(() => {
    const initHands = async () => {
      try {
        const hands = new Hands({
          locateFile: (file) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`;
          },
        });

        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 1,
          minDetectionConfidence: 0.7,
          minTrackingConfidence: 0.5,
        });

        hands.onResults(onResults);
        // Do not await initialize(): it can hang on some networks while
        // fetching model files. MediaPipe loads lazily on first frame.
        handsRef.current = hands;
        setIsLoading(false);
      } catch (err) {
        console.error("Failed to initialize MediaPipe Hands:", err);
        setError("Hand tracking failed to load. Check your connection and refresh.");
        setIsLoading(false);
      }
    };

    initHands();

    return () => {
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
    };
  }, [onResults]);

  // Start camera. Ask for the stream directly so permission errors are
  // clear, then feed frames to MediaPipe ourselves.
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const [cameraOn, setCameraOn] = useState(false);

  const startCamera = useCallback(async () => {
    const video = videoRef.current;
    if (!video) { setError("Camera view is not ready yet"); return; }
    if (!handsRef.current) { setError("Hand tracking is still loading, try again in a moment"); return; }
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
      const pump = async () => {
        if (!streamRef.current) return;
        if (handsRef.current && video.readyState >= 2) {
          try { await handsRef.current.send({ image: video }); } catch { /* frame dropped */ }
        }
        rafRef.current = requestAnimationFrame(pump);
      };
      pump();
    } catch (err: any) {
      console.error("Failed to start camera:", err);
      if (err?.name === "NotAllowedError") setError("Camera permission was blocked. Allow camera access in the address bar, then press Enable camera.");
      else if (err?.name === "NotFoundError") setError("No camera was found on this device.");
      else if (err?.name === "NotReadableError") setError("Your camera is busy in another app. Close it there, then press Enable camera.");
      else setError("Could not start the camera. Check permissions and press Enable camera.");
      setCameraOn(false);
    }
  }, [videoRef]);

  // Stop camera
  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
    if (cameraRef.current) {
      cameraRef.current.stop();
      cameraRef.current = null;
    }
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

export default useHandGesture;
