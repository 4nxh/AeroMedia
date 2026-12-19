# AeroMedia

AeroMedia is a gesture controlled media player that runs in the browser. Instead of reaching for the mouse, you control video playback with hand gestures in front of your webcam. It is built for the moments when touching a screen is awkward, like cooking with messy hands, following a workout, or watching a lecture from across the room.

Live demo: https://aero-media-swart.vercel.app

The player sits beside a live camera feed. As you move your hand, AeroMedia recognises the gesture and turns it into a playback action. The guide beside the player lights up with the gesture it currently sees, and a large label flashes on the video when an action registers, so you can tell from a distance that it worked.

## Gestures

| Gesture | Action |
| --- | --- |
| Open palm | Play |
| Closed fist | Pause |
| Pinch | Volume, based on how far apart your thumb and index finger are |
| Pointing | Skip forward 10 seconds |
| Peace sign | Skip back 10 seconds |

Each pose fires once. Drop your hand and show the gesture again to repeat it, so holding a pose up does not trigger play or skip over and over.

## Features

- **Trained gesture recognition** with the MediaPipe Gesture Recognizer, which classifies open palm, closed fist, pointing, and peace sign directly with a confidence score instead of guessing from finger angles
- **Pinch volume control** measured against your hand size, so it works whether you sit near or far from the camera, and a fully closed pinch stays a pinch instead of turning into a fist pause
- **Your own videos** through the upload button, played locally in the browser, with a sample video loaded by default
- **Playback controls** for play and pause, seeking, volume, skip forward and back, speed from 0.5x to 2x, fullscreen, and picture in picture
- **Keyboard fallback** with space to play or pause, arrows to seek and set volume, S for speed, F for fullscreen, I for picture in picture, and M to mute
- **Camera that starts when you ask** through an Enable camera button, with clear messages if permission is blocked or the camera is busy in another app

## How it works

The webcam feed is processed frame by frame in the browser. The MediaPipe Gesture Recognizer returns the gesture it sees and how confident it is, and AeroMedia only accepts a gesture above a confidence threshold that holds for a few frames, so single frame misreads do not fire actions. Pinch is measured from the hand landmarks the same model returns. The recognised gesture is then applied to the video element.

Everything runs on your device. The camera feed is used for gesture recognition in the browser and is not uploaded anywhere.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints, click Enable camera, and allow camera access when the browser asks. Good lighting and keeping your whole hand in frame make recognition much more reliable.

## Tech stack

- **Frontend:** React, TypeScript, and Vite
- **Hand tracking:** MediaPipe Tasks Vision Gesture Recognizer
- **UI:** Tailwind CSS, shadcn/ui components, and Lucide icons
