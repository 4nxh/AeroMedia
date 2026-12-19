import { useRef } from "react";
import { Hand, Grab, Volume2, Pointer, SkipBack, Keyboard } from "lucide-react";
import Header from "@/components/Header";
import CameraFeed from "@/components/CameraFeed";
import VideoPlayer from "@/components/VideoPlayer";
import { useHandGesture, GestureType } from "@/hooks/useHandGesture";

const GESTURES: { icon: typeof Hand; name: GestureType; action: string }[] = [
  { icon: Hand, name: "Open Palm", action: "Play" },
  { icon: Grab, name: "Closed Fist", action: "Pause" },
  { icon: Volume2, name: "Pinch", action: "Volume, spread to raise" },
  { icon: Pointer, name: "Pointing", action: "Skip forward 10 seconds" },
  { icon: SkipBack, name: "Peace Sign", action: "Skip back 10 seconds" },
];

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
    cameraOn,
  } = useHandGesture(videoRef, canvasRef);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-6 lg:py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Watch without touching anything
            </h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
              AeroMedia reads your hand through the webcam and turns gestures
              into playback controls. Cooking, workouts, presentations, or a
              couch across the room.
            </p>
          </div>
          <div
            aria-live="polite"
            className="flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm"
          >
            <span
              className={`h-2 w-2 rounded-full ${isDetecting ? "bg-emerald-400" : "bg-muted-foreground/50"}`}
            />
            <span className="font-medium">
              {cameraOn ? (gesture === "No Hand" ? "Show a gesture" : gesture) : "Camera off"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <section aria-label="Video player" className="lg:col-span-2">
            <VideoPlayer gesture={gesture} pinchDistance={pinchDistance} />
            <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <Keyboard className="h-4 w-4 shrink-0" aria-hidden />
              Space plays, arrows seek and set volume, S speed, F fullscreen,
              I mini player, M mute.
            </p>
          </section>

          <aside className="space-y-5">
            <CameraFeed
              videoRef={videoRef}
              canvasRef={canvasRef}
              isDetecting={isDetecting}
              isLoading={isLoading}
              error={error}
              fps={fps}
              gesture={gesture}
              cameraOn={cameraOn}
              onEnableCamera={startCamera}
            />

            <section
              aria-label="Gesture guide"
              className="overflow-hidden rounded-xl border border-border bg-card"
            >
              <h2 className="border-b border-border px-4 py-3 text-sm font-semibold">
                Gesture guide
              </h2>
              <ul className="divide-y divide-border">
                {GESTURES.map(({ icon: Icon, name, action }) => {
                  const active = cameraOn && gesture === name;
                  return (
                    <li
                      key={name}
                      className={`flex items-center gap-3 px-4 py-2.5 transition-colors duration-200 ${active ? "bg-primary/10" : ""}`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium leading-tight">{name}</span>
                        <span className="block truncate text-xs text-muted-foreground">{action}</span>
                      </span>
                      {active && (
                        <span className="ml-auto text-xs font-semibold uppercase tracking-wide text-primary">
                          Live
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default Index;
