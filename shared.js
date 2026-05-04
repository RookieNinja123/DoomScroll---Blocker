// ReelLimiter shared helpers for both platforms.

const DAILY_LIMIT = 8;
let blockPauseIntervalId = null;

function getPlatformConfig(platform) {
  if (platform === "youtube") {
    return {
      countKey: "youtubeCount",
      lastResetKey: "youtubeLastReset",
      label: "shorts watched"
    };
  }

  return {
    countKey: "instagramCount",
    lastResetKey: "instagramLastReset",
    label: "reels watched"
  };
}

function getPlatformName(platform) {
  return platform === "youtube" ? "Shorts" : "Reels";
}

function loadPlatformState(platform) {
  const config = getPlatformConfig(platform);

  return new Promise((resolve) => {
    chrome.storage.local.get(
      [config.countKey, config.lastResetKey],
      (result) => {
        resolve({
          count: result[config.countKey] || 0,
          lastReset: result[config.lastResetKey] || null
        });
      }
    );
  });
}

function savePlatformState(platform, nextState) {
  const config = getPlatformConfig(platform);
  const payload = {};

  if (Object.prototype.hasOwnProperty.call(nextState, "count")) {
    payload[config.countKey] = nextState.count;
  }

  if (Object.prototype.hasOwnProperty.call(nextState, "lastReset")) {
    payload[config.lastResetKey] = nextState.lastReset;
  }

  return new Promise((resolve) => {
    chrome.storage.local.set(payload, () => {
      resolve();
    });
  });
}

async function checkDailyReset(platform) {
  const now = Date.now();
  const today = new Date(now).toDateString();
  const state = await loadPlatformState(platform);
  const lastResetDay = state.lastReset
    ? new Date(state.lastReset).toDateString()
    : null;

  if (lastResetDay !== today) {
    console.log(`Resetting ${platform} daily count`);
    await savePlatformState(platform, {
      count: 0,
      lastReset: now
    });
    return { count: 0, lastReset: now };
  }

  return state;
}

async function incrementCount(platform) {
  const state = await loadPlatformState(platform);
  const newCount = state.count + 1;

  await savePlatformState(platform, { count: newCount });
  console.log(`${platform} count:`, newCount);

  if (newCount >= DAILY_LIMIT) {
    blockUser(platform, newCount);
  }
}

async function blockUser(platform, forcedCount) {
  if (document.getElementById("reel-limiter-overlay")) {
    return;
  }

  enforceBlockedVideoState();
  document.body.style.overflow = "hidden";

  const config = getPlatformConfig(platform);
  const state = await loadPlatformState(platform);
  const watchedCount = forcedCount || state.count || DAILY_LIMIT;
  const totalSeconds = watchedCount * 90;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const timeSpent = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

  const overlay = document.createElement("div");
  overlay.id = "reel-limiter-overlay";
  overlay.className = "fixed inset-0 flex items-center justify-center";

  const content = document.createElement("div");
  content.className = "reel-limiter-content flex flex-col";

  const eyebrow = document.createElement("p");
  eyebrow.className = "reel-limiter-eyebrow";
  const dot = document.createElement("span");
  dot.className = "reel-limiter-dot";
  eyebrow.appendChild(dot);
  eyebrow.appendChild(document.createTextNode(" Limit reached"));

  const title = document.createElement("h1");
  title.className = "reel-limiter-title";
  title.innerHTML = `Kati scroll<br><em class="reel-limiter-accent">garxas?</em>`;

  const subtitle = document.createElement("p");
  subtitle.className = "reel-limiter-subtitle";
  subtitle.textContent = `Aaja ko ${getPlatformName(platform)} limit pugisakyo. Ekchin break linu.`;

  const divider = document.createElement("div");
  divider.className = "reel-limiter-divider";

  const stats = document.createElement("div");
  stats.className = "reel-limiter-stats";

  function makeStat(num, label) {
    const stat = document.createElement("div");
    stat.className = "reel-limiter-stat";

    const numEl = document.createElement("span");
    numEl.className = "reel-limiter-stat-num";
    numEl.textContent = num;

    const labelEl = document.createElement("span");
    labelEl.className = "reel-limiter-stat-label";
    labelEl.textContent = label;

    stat.appendChild(numEl);
    stat.appendChild(labelEl);
    return stat;
  }

  function makeSep() {
    const sep = document.createElement("div");
    sep.className = "reel-limiter-stat-sep";
    return sep;
  }

  stats.appendChild(makeStat(watchedCount, config.label));
  stats.appendChild(makeSep());
  stats.appendChild(makeStat(timeSpent, "time spent"));
  stats.appendChild(makeSep());
  stats.appendChild(makeStat(DAILY_LIMIT, "daily limit"));

  const footer = document.createElement("p");
  footer.className = "reel-limiter-footer";
  footer.innerHTML =
    `<strong>${getPlatformName(platform)} will unlock tomorrow.</strong><br>` +
    "You've reached your limit for today. Come back tomorrow.";

  content.appendChild(eyebrow);
  content.appendChild(title);
  content.appendChild(subtitle);
  content.appendChild(divider);
  content.appendChild(stats);
  content.appendChild(footer);
  overlay.appendChild(content);

  document.body.appendChild(overlay);
}

function enforceBlockedVideoState() {
  document.querySelectorAll("video").forEach((video) => {
    video.pause();
    video.muted = true;
  });

  if (blockPauseIntervalId) {
    clearInterval(blockPauseIntervalId);
  }

  blockPauseIntervalId = setInterval(() => {
    if (!document.getElementById("reel-limiter-overlay")) {
      clearInterval(blockPauseIntervalId);
      blockPauseIntervalId = null;
      return;
    }

    const videos = document.querySelectorAll("video");

    if (!videos.length) {
      return;
    }

    videos.forEach((video) => {
      video.pause();
      video.muted = true;
    });
  }, 250);
}

function destroyBlockUser() {
  const overlay = document.getElementById("reel-limiter-overlay");

  if (blockPauseIntervalId) {
    clearInterval(blockPauseIntervalId);
    blockPauseIntervalId = null;
  }

  if (overlay) {
    overlay.remove();
  }

  document.body.style.overflow = "";
}
