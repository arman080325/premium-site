/* ============================================================
   Seamless two-video crossfade loop
   reel1 -> (fade) -> reel2 -> (fade) -> reel1 -> ...
============================================================ */
(() => {
  const FADE = 1200;                 // must match --fade in CSS (ms)
  const videos = Array.from(document.querySelectorAll(".hero__video"));
  const bars   = Array.from(document.querySelectorAll(".reel-bar"));
  if (videos.length < 2) return;

  let current = 0;
  let switching = false;

  // --- reel progress bars ---------------------------------
  function paintBars(activeIdx, ratio) {
    bars.forEach((bar, i) => {
      const fill = bar.querySelector(".reel-bar__fill");
      bar.classList.toggle("is-live", i === activeIdx);
      fill.style.width = i === activeIdx ? `${Math.min(ratio, 1) * 100}%`
                       : i <  activeIdx ? "100%" : "0%";
    });
  }

  // --- crossfade to the other clip ------------------------
  function crossfade() {
    if (switching) return;
    switching = true;

    const cur  = videos[current];
    const next = (current + 1) % videos.length;
    const nx   = videos[next];

    nx.currentTime = 0;
    const play = nx.play();
    if (play && play.catch) play.catch(() => {});

    nx.classList.add("is-active");     // fade in
    cur.classList.remove("is-active"); // fade out

    window.setTimeout(() => {
      cur.pause();                     // free CPU on the hidden clip
      cur.currentTime = 0;
      current = next;
      switching = false;
    }, FADE);
  }

  // --- per-frame: drive bar + trigger handoff -------------
  function onTime() {
    const v = videos[current];
    if (!v.duration) return;
    paintBars(current, v.currentTime / v.duration);

    // start the fade a touch before the clip ends so it overlaps
    if (!switching && v.duration - v.currentTime <= FADE / 1000) {
      crossfade();
    }
  }
  videos.forEach(v => v.addEventListener("timeupdate", onTime));

  // safety net if a clip ever reaches its hard end first
  videos.forEach((v, i) =>
    v.addEventListener("ended", () => { if (i === current) crossfade(); })
  );

  // --- kick off (handle autoplay policies) ----------------
  function start() {
    const first = videos[0];
    const p = first.play();
    if (p && p.catch) {
      p.catch(() => {
        // autoplay blocked — start on first interaction
        const resume = () => {
          videos[current].play().catch(() => {});
          window.removeEventListener("pointerdown", resume);
          window.removeEventListener("keydown", resume);
        };
        window.addEventListener("pointerdown", resume, { once: true });
        window.addEventListener("keydown", resume, { once: true });
      });
    }
  }

  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);

  // entrance animations
  requestAnimationFrame(() => document.body.classList.add("ready"));

  // pause everything when the tab is hidden (battery / correctness)
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) videos.forEach(v => v.pause());
    else videos[current].play().catch(() => {});
  });
})();
