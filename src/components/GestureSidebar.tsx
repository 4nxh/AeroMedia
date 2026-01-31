
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import {
    Menu,
    Play,
    Pause,
    Volume2,
    SkipForward,
    SkipBack,
} from "lucide-react";

interface GestureItem {
    id: string;
    name: string;
    icon: React.ReactNode;
    gesture: string;
    description: string;
}

const gestures: GestureItem[] = [
    {
        id: "play",
        name: "Play",
        icon: <Play className="h-4 w-4" />,
        gesture: "Open Palm",
        description: "Show open palm to play media",
    },
    {
        id: "pause",
        name: "Pause",
        icon: <Pause className="h-4 w-4" />,
        gesture: "Closed Fist",
        description: "Make a fist to pause media",
    },
    {
        id: "volume",
        name: "Volume Control",
        icon: <Volume2 className="h-4 w-4" />,
        gesture: "Pinch",
        description: "Pinch fingers to control volume",
    },
    {
        id: "skip-forward",
        name: "Skip Forward",
        icon: <SkipForward className="h-4 w-4" />,
        gesture: "Pointing",
        description: "Point finger to skip forward 10s",
    },
    {
        id: "skip-back",
        name: "Skip Backward",
        icon: <SkipBack className="h-4 w-4" />,
        gesture: "Peace Sign",
        description: "Peace sign to skip backward 10s",
    },
];

const GestureSidebar = () => {
    return (
        <Sheet>
            <SheetTrigger asChild>
                <button className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground transition-colors">
                    <Menu className="h-5 w-5" />
                </button>
            </SheetTrigger>
            <SheetContent>
                <SheetHeader>
                    <SheetTitle>Gesture Library</SheetTitle>
                    <SheetDescription>
                        Learn how to control media with hand gestures
                    </SheetDescription>
                </SheetHeader>
                <div className="mt-6 flex flex-col gap-4">
                    {gestures.map((item) => (
                        <div
                            key={item.id}
                            className="flex items-start gap-4 rounded-lg border border-border bg-card p-3 shadow-sm"
                        >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
                                {item.icon}
                            </div>
                            <div>
                                <h4 className="font-medium leading-none mb-1 {item.name}">
                                    {item.name}
                                </h4>
                                <div className="text-sm text-muted-foreground">
                                    <span className="font-semibold text-primary">
                                        {item.gesture}
                                    </span>
                                    : {item.description}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </SheetContent>
        </Sheet>
    );
};

export default GestureSidebar;
