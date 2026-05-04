// ReelLimiter logic for Instagram Reels only.

console.log("ReelLimiter Instagram loaded on:", window.location.href);

let instagramReelsIntervalId = null;
let instagramRouteIntervalId = null;
let instagramObserver = null;
let lastKnownInstagramUrl = window.location.href;
let isInstagramInitializing = false;
let isInstagramInitialized = false;

function isInstagramReelsContext() {
  return (
    (window.location.href.includes("/reels/") ||
      window.location.href.includes("/reel/")) &&
    Boolean(document.querySelector("video"))
  );
}

async function initInstagram() {
  if (isInstagramInitializing) {
    return;
  }

  isInstagramInitializing = true;

  try {
    if (
      isInstagramInitialized &&
      instagramReelsIntervalId &&
      isInstagramReelsContext()
    ) {
      return;
    }

    clearInstagramDetection();

    if (!isInstagramReelsContext()) {
      document.documentElement.style.filter = "";
      destroyBlockUser();
      isInstagramInitialized = false;
      return;
    }

    document.documentElement.style.filter = "grayscale(100%)";

    const state = await checkDailyReset("instagram");

    if (state.count >= DAILY_LIMIT) {
      blockUser("instagram", state.count);
    }

    detectInstagramReels();
    isInstagramInitialized = true;
  } finally {
    isInstagramInitializing = false;
  }
}

function detectInstagramReels() {
  let currentVideoElement = null;
  let currentVideoSignature = "";

  console.log("Instagram reels detector running");

  instagramReelsIntervalId = setInterval(() => {
    const video = document.querySelector("video");
    const nextVideoSrc = video?.currentSrc || video?.src || "";
    const nextVideoSignature =
      `${window.location.href}|${nextVideoSrc}|${video?.poster || ""}`;

    if (!video || !nextVideoSrc) {
      return;
    }

    if (!currentVideoElement && !currentVideoSignature) {
      currentVideoElement = video;
      currentVideoSignature = nextVideoSignature;
      console.log("New reel detected");
      incrementCount("instagram");
      return;
    }

    if (
      video !== currentVideoElement ||
      nextVideoSignature !== currentVideoSignature
    ) {
      currentVideoElement = video;
      currentVideoSignature = nextVideoSignature;
      console.log("New reel detected");
      incrementCount("instagram");
    }
  }, 1000);
}

function clearInstagramDetection() {
  if (instagramReelsIntervalId) {
    clearInterval(instagramReelsIntervalId);
    instagramReelsIntervalId = null;
  }

  isInstagramInitialized = false;
}

function handleInstagramRouteChange() {
  const currentUrl = window.location.href;

  if (currentUrl === lastKnownInstagramUrl) {
    return;
  }

  lastKnownInstagramUrl = currentUrl;
  initInstagram();
}

function startInstagramWatcher() {
  if (!instagramRouteIntervalId) {
    instagramRouteIntervalId = setInterval(() => {
      handleInstagramRouteChange();

      if (isInstagramReelsContext() && !instagramReelsIntervalId) {
        initInstagram();
      }
    }, 1000);
  }

  if (!instagramObserver && document.body) {
    instagramObserver = new MutationObserver(() => {
      handleInstagramRouteChange();

      if (isInstagramReelsContext() && !instagramReelsIntervalId) {
        initInstagram();
      }
    });

    instagramObserver.observe(document.body, {
      childList: true,
      subtree: true
    });
  }
}

startInstagramWatcher();
initInstagram();
