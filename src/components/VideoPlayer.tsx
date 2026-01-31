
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
    Film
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

        // Handle gestures (simplified for revert)
        useEffect(() => {
            if (!videoRef.current) return;
            if (gesture === "Open Palm") videoRef.current.play();
            if (gesture === "Closed Fist") videoRef.current.pause();
            if (gesture === "Pointing") videoRef.current.currentTime += 10;
            if (gesture === "Pinch") {
                videoRef.current.volume = Math.min(1, Math.max(0, pinchDistance));
                setVolume(videoRef.current.volume);
            }
        }, [gesture, pinchDistance]);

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
                                <span className="text-sm font-mono">{formatTime(currentTime)} / {formatTime(duration)}</span>
                            </div>
                            <div className="flex items-center gap-2">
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
