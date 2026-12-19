// The service worker uses this same cache for individual pronunciation playback.
const PRONUNCIATION_CACHE = "deutschbek-offline-audio";
let offlinePronunciationJob;
let offlinePronunciationPanel;

function pronunciationPath(id) {
  return "./course/audio/pronunciation/v1/" + String(id).padStart(5, "0") + ".mp3";
}

function pronunciationKey(text) {
  return text.normalize("NFC").trim().replace(/\s+/g, " ");
}

function offlinePronunciationFiles(lessons) {
  const files = new Map();
  for (const item of lessons) {
    if (!item) continue;
    for (const row of [...(item.words || []), ...(item.must || []), ...(item.audioWords || [])]) {
      if (!row || typeof row[0] !== "string") continue;
      const id = pronunciationIds.get(pronunciationKey(row[0]));
      if (id) files.set(id, new URL(pronunciationPath(id), document.baseURI).href);
    }
  }
  return files;
}

async function cachedPronunciations(cache) {
  return new Set((await cache.keys()).map(request => request.url));
}

// DBP1: file count, then alternating little-endian (id, byte count) and MP3 bytes.
function offlinePronunciationPack(buffer) {
  const view = new DataView(buffer);
  if (buffer.byteLength < 8 || view.getUint32(0) !== 0x44425031) throw new Error("Invalid pronunciation pack");
  const total = view.getUint32(4, true);
  const files = new Map();
  let offset = 8;
  for (let n = 0; n < total; n++) {
    const id = view.getUint32(offset, true);
    const bytes = view.getUint32(offset + 4, true);
    offset += 8;
    if (!id || id > pronunciationIds.size || !bytes || offset + bytes > buffer.byteLength || files.has(id)) {
      throw new Error("Invalid pronunciation entry");
    }
    files.set(id, new Uint8Array(buffer, offset, bytes));
    offset += bytes;
  }
  if (offset !== buffer.byteLength) throw new Error("Unexpected pronunciation pack size");
  return files;
}

async function saveOfflinePronunciations(level, files, onProgress) {
  const cache = await caches.open(PRONUNCIATION_CACHE);
  const saved = await cachedPronunciations(cache);
  const remaining = [...files].filter(([, url]) => !saved.has(url));
  let done = files.size - remaining.length;
  if (!remaining.length) return;
  let pack;
  if (level) {
    onProgress("Daraja audiosi yuklanmoqda…");
    const response = await fetch("./course/audio/pronunciation/offline/v1-" + level + ".bin");
    if (!response.ok) throw new Error("Pronunciation download failed");
    pack = offlinePronunciationPack(await response.arrayBuffer());
  }
  onProgress("Saqlanmoqda · " + done + " / " + files.size);
  // Bound concurrent downloads and cache writes. A retry skips files already written.
  for (let offset = 0; offset < remaining.length; offset += 8) {
    const batch = remaining.slice(offset, offset + 8);
    const results = await Promise.allSettled(batch.map(async ([id, url]) => {
      const bytes = pack?.get(id);
      const response = bytes ? new Response(bytes, {headers: {"Content-Type": "audio/mpeg"}}) : await fetch(url);
      if (response.status !== 200) throw new Error("Pronunciation file unavailable");
      await cache.put(url, response);
    }));
    done += results.filter(result => result.status === "fulfilled").length;
    if (!pack || offset % 64 === 0 || done === files.size) {
      onProgress("Saqlanmoqda · " + done + " / " + files.size);
    }
    const failed = results.find(result => result.status === "rejected");
    if (failed) throw failed.reason;
  }
}

function mountOfflinePronunciation(parent, lessons, level, before) {
  if (!window.caches || !navigator.serviceWorker) return;
  const files = offlinePronunciationFiles(lessons);
  if (!files.size) return;
  const panel = document.createElement("section");
  panel.className = "offline-pronunciation";
  panel.innerHTML = '<button class="btn alt" type="button" data-offline-pronunciation></button>' +
    '<p class="m" data-offline-status role="status"></p>';
  const button = panel.querySelector("button");
  const status = panel.querySelector("p");
  const label = level ? level + " darajasi so‘z audiosini yuklash" : "Dars so‘z audiosini yuklash";
  const key = level || [...files.keys()].join(",");
  button.textContent = label;
  parent.insertBefore(panel, before || null);
  let complete = false;
  let notice = "";
  function render() {
    if (!panel.isConnected) return;
    button.disabled = complete || !!offlinePronunciationJob;
    button.textContent = complete ? "So‘z audiosi yuklangan ✓" : label;
    status.textContent = offlinePronunciationJob
      ? (offlinePronunciationJob.key === key ? offlinePronunciationJob.message : "Boshqa audio to‘plami yuklanmoqda…")
      : notice || (complete ? "Internetsiz tinglashingiz mumkin." : files.size + " ta audio · oflayn tinglash uchun");
  }
  offlinePronunciationPanel = {
    render,
    async refresh() {
      try {
        const cache = await caches.open(PRONUNCIATION_CACHE);
        const saved = await cachedPronunciations(cache);
        complete = [...files.values()].every(url => saved.has(url));
      } catch {
        notice = "Brauzer audio uchun xotiraga ruxsat bermadi.";
      }
      render();
    }
  };
  button.onclick = async function() {
    if (offlinePronunciationJob || complete) return;
    notice = "";
    if (!navigator.onLine) {
      notice = "Yuklashni boshlash uchun internetga ulaning.";
      render();
      return;
    }
    offlinePronunciationJob = {key, message: "Yuklanmoqda…"};
    render();
    try {
      await saveOfflinePronunciations(level, files, function(message) {
        offlinePronunciationJob.message = message;
        offlinePronunciationPanel.render();
      });
    } catch (error) {
      notice = error.name === "QuotaExceededError" ? "Audio uchun xotirada joy yetarli emas." :
        "Yuklash to‘xtadi. Internetni tekshirib, yana bosing.";
    } finally {
      offlinePronunciationJob = null;
      await offlinePronunciationPanel.refresh();
    }
  };
  render();
  offlinePronunciationPanel.refresh();
}
