
import { useRef, useEffect } from "react";
import Header from "@/components/Header";
import CameraFeed from "@/components/CameraFeed";
import VideoPlayer from "@/components/VideoPlayer";
import { useHandGesture } from "@/hooks/useHandGesture";

const Index = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const {
    gesture,
    isDetecting,
    isLoading,
    error,
    fps,
    pinchDistance,
    startCamera,
  } = useHandGesture(videoRef, canvasRef);

  // Auto-start camera when hook is ready
  useEffect(() => {
    if (!isLoading && !error) {
      startCamera();
    }
  }, [isLoading, error, startCamera]);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">AeroMedia Player</h1>
          <p className="text-muted-foreground">Control playback with hand gestures.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <VideoPlayer gesture={gesture} pinchDistance={pinchDistance} />
          </div>

          <div className="space-y-6">
            <CameraFeed
              videoRef={videoRef}
              canvasRef={canvasRef}
              isDetecting={isDetecting}
              isLoading={isLoading}
              error={error}
              fps={fps}
              gesture={gesture}
            />

            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="font-semibold mb-2">Instructions</h3>
              <ul className="text-sm text-muted-foreground list-disc pl-4 space-y-1">
                <li>Show ✋ for Play</li>
                <li>Show ✊ for Pause</li>
                <li>Use pinch 🤏 for Volume</li>
                <li>Point ☝️ to skip forward 10s</li>
                <li>Peace ✌️ to skip back 10s</li>
                <li>Keys: space play, arrows seek, S speed, F fullscreen, I mini player, M mute</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;
