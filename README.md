# MoodTunes — Facial Emotion-Driven Playlist Generator

An AI & ML project that detects a user's facial expression via webcam (or uploaded photo) and maps it to curated Spotify playlists with a clear privacy-first camera consent notice.

## Features
- **Milestone 1 (Emotion Detection):** FER-2013 CNN notebook (`notebooks/emotion_detection.ipynb`) + real-time browser inference using `@vladmandic/face-api` (`TinyFaceDetector` + `FaceExpressionNet`).
- **Milestone 2 (Music Mapping & App):** Maps 7 emotions (`Happy`, `Sad`, `Angry`, `Neutral`, `Surprised`, `Fearful`, `Disgusted`) to Spotify playlists with embedded player + optional Spotify Web API track fetching.
- **Privacy First:** Explicit camera consent notice; all webcam processing stays locally in the browser.

## Run Locally
```bash
python -m http.server 4100
```
Open `http://127.0.0.1:4100` in your browser.
