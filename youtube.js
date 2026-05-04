// ReelLimiter logic for YouTube Shorts only.

console.log("ReelLimiter YouTube loaded on:", window.location.href);

let youtubeShortsIntervalId = null;
let youtubeRouteIntervalId = null;
let youtubeBootstrapIntervalId = null;
let youtubeObserver = null;
let lastKnownYoutubeUrl = window.location.href;
let isYoutubeInitializing = false;
let isYoutubeInitialized = false;

function isYouTubeShortsPage() {
  return window.location.href.includes("/shorts/");
}

function isYouTubeShortsContext() {
  return isYouTubeShortsPage() && Boolean(document.querySelector("video"));
}

async function initYouTube() {
  if (isYoutubeInitializing) {
    return;
  }

  isYoutubeInitializing = true;

  try {
    if (isYoutubeInitialized && youtubeShortsIntervalId && isYouTubeShortsContext()) {
      return;
    }

    clearYouTubeDetection();

    if (!isYouTubeShortsContext()) {
      document.documentElement.style.filter = "";
      destroyBlockUser();
      isYoutubeInitialized = false;
      return;
    }

    document.documentElement.style.filter = "grayscale(100%)";

    const state = await checkDailyReset("youtube");

    if (state.count >= DAILY_LIMIT) {
      blockUser("youtube", state.count);
    }

    detectYouTubeShorts();
    isYoutubeInitialized = true;
  } finally {
    isYoutubeInitializing = false;
  }
}

function detectYouTubeShorts() {
  let lastVideoElement = null;
  let lastVideoSignature = "";

  console.log("Shorts detector running");

  youtubeShortsIntervalId = setInterval(() => {
    const video = document.querySelector("video");
    const currentVideoSrc = video?.currentSrc || video?.src || "";
    const currentVideoSignature = `${window.location.href}|${currentVideoSrc}|${video?.poster || ""}`;

    if (!video || !currentVideoSrc) {
      return;
    }

    if (!lastVideoElement && !lastVideoSignature) {
      lastVideoElement = video;
      lastVideoSignature = currentVideoSignature;
      console.log("New short detected");
      incrementCount("youtube");
      return;
    }

    if (video !== lastVideoElement || currentVideoSignature !== lastVideoSignature) {
      lastVideoElement = video;
      lastVideoSignature = currentVideoSignature;
      console.log("Video changed detected");
      console.log("New short detected");
      incrementCount("youtube");
    }
  }, 500);
}

function clearYouTubeDetection() {
  if (youtubeShortsIntervalId) {
    clearInterval(youtubeShortsIntervalId);
    youtubeShortsIntervalId = null;
  }

  if (youtubeBootstrapIntervalId) {
    clearInterval(youtubeBootstrapIntervalId);
    youtubeBootstrapIntervalId = null;
  }

  isYoutubeInitialized = false;
}

function handleYouTubeRouteChange() {
  const currentUrl = window.location.href;

  if (currentUrl === lastKnownYoutubeUrl) {
    return;
  }

  lastKnownYoutubeUrl = currentUrl;
  initYouTube();
}

function ensureYouTubeShortsReady() {
  if (!isYouTubeShortsPage()) {
    if (youtubeBootstrapIntervalId) {
      clearInterval(youtubeBootstrapIntervalId);
      youtubeBootstrapIntervalId = null;
    }
    return;
  }

  if (youtubeShortsIntervalId || youtubeBootstrapIntervalId) {
    return;
  }

  youtubeBootstrapIntervalId = setInterval(() => {
    if (!isYouTubeShortsPage()) {
      clearInterval(youtubeBootstrapIntervalId);
      youtubeBootstrapIntervalId = null;
      return;
    }

    if (!document.querySelector("video")) {
      return;
    }

    clearInterval(youtubeBootstrapIntervalId);
    youtubeBootstrapIntervalId = null;
    initYouTube();
  }, 250);
}

function startYouTubeWatcher() {
  if (!youtubeRouteIntervalId) {
    youtubeRouteIntervalId = setInterval(() => {
      handleYouTubeRouteChange();

      ensureYouTubeShortsReady();
    }, 1000);
  }

  if (!youtubeObserver && document.body) {
    youtubeObserver = new MutationObserver(() => {
      handleYouTubeRouteChange();

      ensureYouTubeShortsReady();
    });

    youtubeObserver.observe(document.body, {
      childList: true,
      subtree: true
    });
  }
}

startYouTubeWatcher();
ensureYouTubeShortsReady();
initYouTube();
