
import {
    Play,
    Pause,
    Volume2,
    SkipForward,
    SkipBack,
    VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

interface ControlIslandProps {
    isPlaying: boolean;
    onPlayPause: () => void;
    onVolumeChange: (value: number[]) => void;
    volume: number;
    onSeek: (value: number[]) => void;
    currentTime: number;
    duration: number;
    onSkipForward: () => void;
    onSkipBackward: () => void;
}

const ControlIsland = ({
    isPlaying,
    onPlayPause,
    onVolumeChange,
    volume,
    onSeek,
    currentTime,
    duration,
    onSkipForward,
    onSkipBackward,
}: ControlIslandProps) => {
    const formatTime = (time: number) => {
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes}:${seconds.toString().padStart(2, "0")}`;
    };

    return (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg px-4">
            <div className="flex flex-col gap-2 rounded-2xl border border-border bg-background/80 p-4 shadow-xl backdrop-blur-lg">
                {/* Progress Bar */}
                <div className="flex items-center gap-2 text-xs text-muted-foreground w-full">
                    <span>{formatTime(currentTime)}</span>
                    <Slider
                        value={[currentTime]}
                        max={duration || 100}
                        step={1}
                        onValueChange={onSeek}
                        className="flex-1"
                    />
                    <span>{formatTime(duration)}</span>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        {/* Volume Control */}
                        <div className="flex items-center gap-2 w-24">
                            <Volume2 className="h-4 w-4 text-muted-foreground" />
                            <Slider
                                value={[volume]}
                                max={1}
                                step={0.1}
                                onValueChange={onVolumeChange}
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onSkipBackward}
                            className="rounded-full"
                        >
                            <SkipBack className="h-5 w-5" />
                        </Button>

                        <Button
                            size="icon"
                            onClick={onPlayPause}
                            className="h-12 w-12 rounded-full shadow-md"
                        >
                            {isPlaying ? (
                                <Pause className="h-6 w-6" />
                            ) : (
                                <Play className="h-6 w-6 ml-1" />
                            )}
                        </Button>

                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onSkipForward}
                            className="rounded-full"
                        >
                            <SkipForward className="h-5 w-5" />
                        </Button>
                    </div>

                    <div className="w-24"></div>
                </div>
            </div>
        </div>
    );
};

export default ControlIsland;
