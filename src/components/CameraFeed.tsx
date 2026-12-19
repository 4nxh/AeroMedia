
import { forwardRef } from "react";
import { Camera, Loader2, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GestureType } from "@/hooks/useHandGesture";

interface CameraFeedProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  isDetecting: boolean;
  isLoading: boolean;
  error: string | null;
  fps: number;
  gesture: GestureType;
  cameraOn?: boolean;
  onEnableCamera?: () => void;
}

const CameraFeed = forwardRef<HTMLDivElement, CameraFeedProps>(
  ({ videoRef, canvasRef, isDetecting, isLoading, error, fps, gesture, cameraOn, onEnableCamera }, ref) => {
    return (
      <div
        ref={ref}
        className="relative overflow-hidden rounded-xl border border-border bg-card shadow-sm"
      >
        <div className="absolute left-3 top-3 z-10 flex items-center gap-2 rounded-md bg-background/80 px-2 py-1 text-xs backdrop-blur-sm">
          <div className={`h-2 w-2 rounded-full ${isDetecting ? "bg-green-500 animate-pulse" : "bg-yellow-500"}`} />
          <span>{isDetecting ? "Live" : "Waiting"}</span>
        </div>

        {isDetecting && gesture !== "No Hand" && (
          <div className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-md bg-primary/20 px-2 py-1 text-xs font-medium text-primary backdrop-blur-sm border border-primary/20">
            {gesture}
          </div>
        )}

        <div className="relative aspect-video w-full bg-muted">
          <video
            ref={videoRef}
            className="absolute inset-0 h-full w-full object-cover"
            autoPlay
            playsInline
            muted
            style={{ transform: "scaleX(-1)" }}
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 h-full w-full pointer-events-none"
            style={{ transform: "scaleX(-1)" }}
          />

          {(!cameraOn || isLoading || error) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm">
              {isLoading ? (
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              ) : (
                <WifiOff className="h-8 w-8 text-destructive" />
              )}
              <p className="mt-2 max-w-xs text-center text-sm text-muted-foreground">{error || (isLoading ? "Loading hand tracking..." : "Camera is off. Enable it to control playback with gestures.")}</p>
              {!isLoading && onEnableCamera && (
                <Button size="sm" className="mt-3" onClick={onEnableCamera}>
                  <Camera className="h-4 w-4 mr-2" /> Enable camera
                </Button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          <span>FPS: {fps}</span>
          <span>Status: {error ? "Error" : isDetecting ? "Active" : "Ready"}</span>
        </div>
      </div>
    );
  }
);

CameraFeed.displayName = "CameraFeed";

export default CameraFeed;
