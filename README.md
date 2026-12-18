# AeroMedia

AeroMedia is a gesture controlled media player that runs in the browser. Instead of reaching for the mouse, you control video playback with hand gestures in front of your webcam.

The player sits beside a live camera feed. As you move your hand, AeroMedia tracks it, recognises the gesture, and turns it into a playback action. The camera panel shows the tracked hand landmarks, the gesture it currently sees, and the detection frame rate, so you can tell at a glance whether tracking is working.

## Gestures

| Gesture | Action |
| --- | --- |
| Open palm | Play |
| Closed fist | Pause |
| Pinch | Volume, based on how far apart your thumb and index finger are |
| Pointing | Skip forward 10 seconds |

A gesture library in the header menu lists the gestures, and the on screen instructions keep the basics visible while you use the player. The peace sign is recognised by the tracker and listed in the library, but it is not wired to skip backward in the player yet.

## Features

- **Hand tracking in the browser** using MediaPipe Hands, with the hand skeleton drawn over the mirrored camera feed
- **Pinch volume control** that maps the distance between your thumb and index finger to the volume level
- **Your own videos** through the upload button, played locally in the browser, with a sample video loaded by default
- **Standard playback controls** as a fallback, including play and pause, seeking, volume, and skip forward and backward
- **Live tracking status** with a waiting or live indicator, the current gesture name, and frames per second
- **Light and dark themes** with a toggle in the header

## How it works

The webcam feed is processed frame by frame by MediaPipe Hands, which returns 21 hand landmarks. AeroMedia classifies those landmarks into gestures by checking which fingers are extended and measuring the pinch distance between the thumb and index finger. The recognised gesture is then applied to the video element, so an open palm starts playback, a fist pauses it, pointing jumps ahead, and pinching sets the volume.

Everything runs on your device. The camera feed is used for gesture recognition in the browser and is not uploaded anywhere.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints and allow camera access when the browser asks. Good lighting and keeping your whole hand in frame make recognition much more reliable.

## Tech stack

- **Frontend:** React, TypeScript, and Vite
- **Hand tracking:** MediaPipe Hands and MediaPipe Camera Utils
- **UI:** Tailwind CSS, shadcn/ui components, and Lucide icons
