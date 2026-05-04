# ReelLimiter

ReelLimiter is a simple Chrome extension that helps reduce doomscrolling on YouTube Shorts and Instagram Reels.

It counts how many short-form videos you watch and blocks the feed after the daily limit is reached.

## What it does

- Tracks Shorts and Reels separately
- Blocks access after `8` videos per day
- Resets automatically the next day
- Shows watch count and estimated time spent

## How to use

1. Download or clone this project.
2. Open Chrome and go to `chrome://extensions/`.
3. Turn on `Developer mode`.
4. Click `Load unpacked`.
5. Select this project folder.

Then open:

- `https://www.youtube.com/shorts/...`
- `https://www.instagram.com/reels/` or `https://www.instagram.com/reel/...`

The extension starts counting automatically.

## How it works

- Runs only on YouTube and Instagram
- Detects when a new Short or Reel is opened
- Saves daily counts with `chrome.storage.local`
- Pauses and blocks the feed once the limit is reached

## Project files

- `manifest.json` - Chrome extension config
- `shared.js` - shared counting, reset, and blocking logic
- `youtube.js` - YouTube Shorts detection
- `instagram.js` - Instagram Reels detection
- `styles.css` - overlay UI

## Notes

- No build step is needed
- This is an unpacked local Chrome extension
