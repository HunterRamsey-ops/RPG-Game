const CACHE = "riftbound-v13";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./script.js",
  "./character-data.js",
  "./character-options.js",
  "./world-data.js",
  "./audio-manager.js",
  "./world-explorer.js",
  "./weather-system.js",
  "./world-renderer.js",
  "./sandbox-mode.js",
  "./deepwater-system.js",
  "./character-creator.js",
  "./manifest.webmanifest",
  "./assets/audio/CREDITS.txt",
  "./assets/audio/music/metal.wav",
  "./assets/audio/music/lofi.wav",
  "./assets/audio/music/trance.wav",
  "./assets/audio/music/classical.wav",
  "./assets/audio/ambience/jungle.wav",
  "./assets/audio/ambience/plains.wav",
  "./assets/audio/ambience/mountains.wav",
  "./assets/audio/ambience/arctic.wav",
  "./assets/audio/ambience/desert.wav",
  "./assets/audio/ambience/wetlands.wav",
  "./assets/audio/ambience/ocean.wav",
  "./assets/audio/sfx/atlas-open.wav",
  "./assets/audio/sfx/realm-select.wav",
  "./assets/audio/sfx/travel.wav",
  "./assets/audio/sfx/dive.wav",
  "./assets/audio/sfx/treasure.wav",
  "./assets/audio/sfx/mount.wav"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
