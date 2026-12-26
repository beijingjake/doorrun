// Keeps the site working offline. Network first, so updates show straight away.
// Bump CACHE when you change what's in ASSETS.
const CACHE = "bj-v96";
// Fonts, character strokes, flags and the drawings for Door Run are big and hardly ever change, so they stay from one update to the next and come straight
// from the device. If one of those files ever does change, change this number too.
const KEEP = "bj-keep-1";
const ASSETS = [
  "./",
  "./account.html",
  "./account.js",
  "./capitals.js",
  "./class.js",
  "./count.js",
  "./dash.css",
  "./drill/modules.js",
  "./drill/vendor/qrcode.min.js",
  "./files.js",
  "./fonts.css",
  "./fonts/LICENCES.txt",
  "./fonts/ar-400.woff2",
  "./fonts/ar-500.woff2",
  "./fonts/ar-700.woff2",
  "./fonts/ar-800.woff2",
  "./fonts/ar-head.woff2",
  "./fonts/cyr-400.woff2",
  "./fonts/cyr-500.woff2",
  "./fonts/cyr-700.woff2",
  "./fonts/cyr-800.woff2",
  "./fonts/display.woff2",
  "./fonts/kai-00.woff2",
  "./fonts/kai-01.woff2",
  "./fonts/kai-02.woff2",
  "./fonts/kai-03.woff2",
  "./fonts/kai-04.woff2",
  "./fonts/kai-05.woff2",
  "./fonts/kai-06.woff2",
  "./fonts/kai-07.woff2",
  "./fonts/kai-08.woff2",
  "./fonts/kai-09.woff2",
  "./fonts/kai-10.woff2",
  "./fonts/kai-11.woff2",
  "./fonts/kai-12.woff2",
  "./fonts/kai-13.woff2",
  "./fonts/kai-14.woff2",
  "./fonts/pen.woff2",
  "./fonts/text-400.woff2",
  "./fonts/text-400i.woff2",
  "./fonts/text-500.woff2",
  "./fonts/text-700.woff2",
  "./fonts/text-800.woff2",
  "./friends.js",
  "./fx.js",
  "./game-kit.js",
  "./geo.js",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./idioms.js",
  "./img/dragon.png",
  "./img/run/art-1.webp",
  "./img/run/tiles-1.webp",
  "./img/who/dog.webp",
  "./img/who/goat.webp",
  "./img/who/horse.webp",
  "./img/who/monkey.webp",
  "./img/who/ox.webp",
  "./img/who/pig.webp",
  "./img/who/rabbit.webp",
  "./img/who/rat.webp",
  "./img/who/rooster.webp",
  "./img/who/snake.webp",
  "./img/who/tiger.webp",
  "./index.html",
  "./lang.js",
  "./manifest.webmanifest",
  "./match.js",
  "./oops.js",
  "./outlines.js",
  "./quiz.js",
  "./rivals.js",
  "./run-cast.js",
  "./run-data.js",
  "./run-scene.js",
  "./run-world.js",
  "./run.css",
  "./run.js",
  "./saved.js",
  "./share.js",
  "./sound.js",
  "./stats.js",
  "./style.css",
  "./supabase.js",
  "./words.js",
  "./account"
];

const kept = (path) => /\/(fonts|strokes|img\/run|img\/flags)\//.test(path);   // flags aren't in the list above: each one's kept the first time somebody plays a level it's in

// Cache each asset on its own: one missing file no longer breaks the whole install.
self.addEventListener("install", (e) => {
  e.waitUntil(
    Promise.all([caches.open(CACHE), caches.open(KEEP)])
      .then(([c, k]) => Promise.all(ASSETS.map((url) => (kept(url) ? k.match(url).then((hit) => hit || k.add(url)) : c.add(new Request(url, { cache: "no-cache" }))).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== KEEP).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Browsers keep a file for ten minutes, so somebody on the site during an update could get the new page with the old styling. Two things stop that:
   pages always ask GitHub if there's a newer one (nearly always a quick no), and pages ask for style.css?v=77, not style.css, so a new page can't
   be handed an old file. In here it's kept without the ?v=77, so there's only ever one copy */
const versioned = (req) => new URL(req.url).searchParams.has("v"), key = (req) => { const u = new URL(req.url); return versioned(req) ? u.origin + u.pathname : req; };
const fresh = (req) => versioned(req) || /\.(?:mp3|png|jpe?g|webp|gif|svg|pdf|json|woff2)$/i.test(new URL(req.url).pathname) ? fetch(req) : fetch(req, { cache: "no-cache" });

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (e.request.headers.has("range")) return;   // audio and video streaming: leave it to the browser
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;

  if (kept(url.pathname)) {   // a font or a stroke file: from the device if it's there
    e.respondWith(caches.open(KEEP).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
      if (res.ok && res.status === 200 && res.type === "basic") c.put(e.request, res.clone()).catch(() => {});
      return res;
    }))));
    return;
  }

  e.respondWith(
    fresh(e.request)
      .then((res) => {
        if (res.ok && res.status === 200 && res.type === "basic") {   // only keep whole, successful files
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(key(e.request), copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(key(e.request)).then((hit) => {
          if (hit) return hit;
          // Offline and not cached: send page requests to the nearest shell.
          if (e.request.mode === "navigate") {
            // /contact is kept as contact.html
            return caches.match(url.origin + url.pathname.replace(/\/$/, "") + ".html").then((page) => page || caches.match(url.pathname.includes("/drill") ? "./drill/index.html" : "./index.html"));
          }
          return Response.error();
        })
      )
  );
});
