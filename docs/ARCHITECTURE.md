# Architecture

The Vite entry is index.html. The browser starts in src/main.js, which connects navigation, dialogs, captions and audio. The joint inspector loads on demand.

| Change                                                     | Start here                           |
| ---------------------------------------------------------- | ------------------------------------ |
| Copy, chapter marks, posters and timing                    | src/config/story.js                  |
| Wheel, touch, keyboard, reduced motion and guided playback | src/core/journey.js                  |
| Frame composition and transitions                          | src/animations/film.js               |
| Waveform, routes and indicators                            | src/animations/signals.js            |
| Gesture choreography                                       | src/animations/performance.js        |
| Camera, tray, clinic and lighting                          | src/scenes/                          |
| Robot geometry and actuator                                | src/robotics/                        |
| Interactive joint viewer                                   | src/components/joint.js              |
| Soundtrack and voice cues                                  | src/audio/sound.js and public/audio/ |
| Typography, layout and overrides                           | src/styles/index.css in import order |

## Motion model

Journey maps scroll to a single reversible position. Film, the model and the captions share this value. Keep poses deterministic so reversing a gesture produces the same frame. Preserve still-frame behavior for reduced motion and the illustrated fallback when WebGL is unavailable.

Public paths resolve from the domain root. Store processed images in public/film or public/art. Keep frame numbers stable when replacing artwork. Frames 44 and 45 show the two contact states. Leave raw production files outside the repository.
