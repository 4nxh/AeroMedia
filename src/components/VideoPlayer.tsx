
import { forwardRef, useImperativeHandle, useRef, useState, useEffect, useCallback } from "react";
import {
    Play,
    Pause,
    Volume2,
    VolumeX,
    SkipForward,
    SkipBack,
    Upload,
    Plus,
    X,
    Film,
    Maximize,
    PictureInPicture2,
    Gauge
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { GestureType } from "@/hooks/useHandGesture";

const DEFAULT_VIDEO = "/demo-video.mp4"; // Assuming this exists or using placeholder
const DEFAULT_POSTER = "/placeholder.svg";

export interface VideoPlayerHandle {
    play: () => void;
    pause: () => void;
    togglePlay: () => void;
    volumeUp: () => void;
    volumeDown: () => void;
    skipForward: () => void;
    skipBackward: () => void;
}

interface VideoPlayerProps {
    gesture: GestureType;
    pinchDistance: number;
}

const VideoPlayer = forwardRef<VideoPlayerHandle, VideoPlayerProps>(
    ({ gesture, pinchDistance }, ref) => {
        const videoRef = useRef<HTMLVideoElement>(null);
        const fileInputRef = useRef<HTMLInputElement>(null);
        const [isPlaying, setIsPlaying] = useState(false);
        const [volume, setVolume] = useState(0.7);
        const [currentTime, setCurrentTime] = useState(0);
        const [duration, setDuration] = useState(0);
        const [showControls, setShowControls] = useState(true);
        const [speed, setSpeed] = useState(1);
        const [feedback, setFeedback] = useState<string | null>(null);
        const containerRef = useRef<HTMLDivElement>(null);
        const lastGestureRef = useRef<string>("No Hand");
        const lastActionAtRef = useRef(0);
        const feedbackTimerRef = useRef<number | undefined>(undefined);

        const flash = useCallback((label: string) => {
            setFeedback(label);
            window.clearTimeout(feedbackTimerRef.current);
            feedbackTimerRef.current = window.setTimeout(() => setFeedback(null), 900);
        }, []);
        const [height, setHeight] = useState("auto");

        // Media upload states
        const [videoSrc, setVideoSrc] = useState<string | undefined>(undefined);
        const [fileName, setFileName] = useState<string | null>(null);

        useImperativeHandle(ref, () => ({
            play: () => videoRef.current?.play(),
            pause: () => videoRef.current?.pause(),
            togglePlay: () => {
                if (videoRef.current?.paused) videoRef.current.play();
                else videoRef.current?.pause();
            },
            volumeUp: () => {
                if (videoRef.current) {
                    videoRef.current.volume = Math.min(1, videoRef.current.volume + 0.1);
                }
            },
            volumeDown: () => {
                if (videoRef.current) {
                    videoRef.current.volume = Math.max(0, videoRef.current.volume - 0.1);
                }
            },
            skipForward: () => {
                if (videoRef.current) videoRef.current.currentTime += 10;
            },
            skipBackward: () => {
                if (videoRef.current) videoRef.current.currentTime -= 10;
            },
        }));

        // Gestures fire once per pose, with a cooldown, so holding a
        // gesture does not trigger the action over and over.
        useEffect(() => {
            const video = videoRef.current;
            if (!video) return;
            if (gesture === "Pinch") {
                video.volume = Math.min(1, Math.max(0, pinchDistance));
                setVolume(video.volume);
                lastGestureRef.current = gesture;
                return;
            }
            if (gesture === "No Hand") {
                lastGestureRef.current = gesture;
                return;
            }
            const now = Date.now();
            if (gesture === lastGestureRef.current) return;
            if (now - lastActionAtRef.current < 1200) return;
            lastGestureRef.current = gesture;
            lastActionAtRef.current = now;
            if (gesture === "Open Palm") { video.play(); flash("Play"); }
            if (gesture === "Closed Fist") { video.pause(); flash("Pause"); }
            if (gesture === "Pointing") { video.currentTime += 10; flash("+10s"); }
            if (gesture === "Peace Sign") { video.currentTime = Math.max(0, video.currentTime - 10); flash("-10s"); }
        }, [gesture, pinchDistance, flash]);

        const cycleSpeed = useCallback(() => {
            const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
            const next = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
            setSpeed(next);
            if (videoRef.current) videoRef.current.playbackRate = next;
            flash(next + "x speed");
        }, [speed, flash]);

        const toggleFullscreen = useCallback(() => {
            if (document.fullscreenElement) document.exitFullscreen();
            else containerRef.current?.requestFullscreen();
        }, []);

        const togglePiP = useCallback(async () => {
            const video = videoRef.current as any;
            if (!video) return;
            try {
                if (document.pictureInPictureElement) await document.exitPictureInPicture();
                else await video.requestPictureInPicture();
            } catch { flash("Picture in picture unavailable"); }
        }, [flash]);

        // Keyboard fallback for when the camera is off or hands are busy.
        useEffect(() => {
            const onKey = (e: KeyboardEvent) => {
                const tag = (e.target as HTMLElement)?.tagName;
                if (tag === "INPUT" || tag === "TEXTAREA") return;
                const video = videoRef.current;
                if (!video) return;
                if (e.code === "Space" || e.key === "k") { e.preventDefault(); togglePlay(); }
                else if (e.key === "ArrowRight" || e.key === "l") { video.currentTime += 10; flash("+10s"); }
                else if (e.key === "ArrowLeft" || e.key === "j") { video.currentTime = Math.max(0, video.currentTime - 10); flash("-10s"); }
                else if (e.key === "ArrowUp") { video.volume = Math.min(1, video.volume + 0.1); setVolume(video.volume); }
                else if (e.key === "ArrowDown") { video.volume = Math.max(0, video.volume - 0.1); setVolume(video.volume); }
                else if (e.key === "f") toggleFullscreen();
                else if (e.key === "i") togglePiP();
                else if (e.key === "s") cycleSpeed();
                else if (e.key === "m") { video.muted = !video.muted; flash(video.muted ? "Muted" : "Unmuted"); }
            };
            window.addEventListener("keydown", onKey);
            return () => window.removeEventListener("keydown", onKey);
        }, [flash, cycleSpeed, toggleFullscreen, togglePiP]);

        const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0];
            if (file) {
                const url = URL.createObjectURL(file);
                setVideoSrc(url);
                setFileName(file.name);
            }
        };

        const togglePlay = () => {
            if (videoRef.current?.paused) videoRef.current.play();
            else videoRef.current?.pause();
        };

        const formatTime = (time: number) => {
            const minutes = Math.floor(time / 60);
            const seconds = Math.floor(time % 60);
            return `${minutes}:${seconds.toString().padStart(2, "0")}`;
        };

        return (
            <div
                ref={containerRef}
                className="relative overflow-hidden rounded-xl border border-border bg-black shadow-lg"
                onMouseEnter={() => setShowControls(true)}
                onMouseLeave={() => setShowControls(false)}
            >
                <video
                    ref={videoRef}
                    src={videoSrc || "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"}
                    className="h-full w-full object-contain aspect-video"
                    onClick={togglePlay}
                    onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                    onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                />

                {feedback && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <span className="rounded-full bg-black/70 px-6 py-3 text-2xl font-semibold text-white">{feedback}</span>
                    </div>
                )}

                {/* Overlays */}
                <div
                    className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 transition-opacity duration-300 ${showControls ? "opacity-100" : "opacity-0"}`}
                >
                    <div className="flex flex-col gap-2">
                        <Slider
                            value={[currentTime]}
                            max={duration}
                            onValueChange={(val) => {
                                if (videoRef.current) videoRef.current.currentTime = val[0];
                            }}
                        />
                        <div className="flex items-center justify-between text-white">
                            <div className="flex items-center gap-2">
                                <Button variant="ghost" size="icon" onClick={togglePlay} className="text-white hover:text-white/80">
                                    {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
                                </Button>
                                <Button variant="ghost" size="icon" aria-label="Back 10 seconds" onClick={() => { if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10); flash("-10s"); }} className="text-white hover:text-white/80">
                                    <SkipBack className="h-5 w-5" />
                                </Button>
                                <Button variant="ghost" size="icon" aria-label="Forward 10 seconds" onClick={() => { if (videoRef.current) videoRef.current.currentTime += 10; flash("+10s"); }} className="text-white hover:text-white/80">
                                    <SkipForward className="h-5 w-5" />
                                </Button>
                                <span className="text-sm font-mono">{formatTime(currentTime)} / {formatTime(duration)}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="ghost" size="sm" aria-label="Playback speed" onClick={cycleSpeed} className="text-white hover:text-white/80">
                                    <Gauge className="h-4 w-4 mr-1" />{speed}x
                                </Button>
                                <Button variant="ghost" size="icon" aria-label="Picture in picture" onClick={togglePiP} className="text-white hover:text-white/80">
                                    <PictureInPicture2 className="h-5 w-5" />
                                </Button>
                                <Button variant="ghost" size="icon" aria-label="Fullscreen" onClick={toggleFullscreen} className="text-white hover:text-white/80">
                                    <Maximize className="h-5 w-5" />
                                </Button>
                                <Volume2 className="h-4 w-4" />
                                <div className="w-24">
                                    <Slider
                                        value={[volume]}
                                        max={1}
                                        step={0.1}
                                        onValueChange={(val) => {
                                            if (videoRef.current) {
                                                videoRef.current.volume = val[0];
                                                setVolume(val[0]);
                                            }
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="video/*"
                    onChange={handleFileChange}
                />

                <Button
                    variant="secondary"
                    size="sm"
                    className="absolute top-4 right-4"
                    onClick={() => fileInputRef.current?.click()}
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Upload
                </Button>
            </div>
        );
    }
);

VideoPlayer.displayName = "VideoPlayer";

export default VideoPlayer;
