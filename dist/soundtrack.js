const music = document.getElementById("soundtrack");
music.volume = 0.45;

function playMusic() {
  if (music.dataset.hold || document.getElementById("loading") || document.hidden || !music.paused) return;
  music.play().catch(error => {
    // A blocked start is retried directly in the next trusted gesture.
    if (!["NotAllowedError", "AbortError"].includes(error.name)) {
      console.warn("Soundtrack playback failed", error);
    }
  });
}

for (const event of ["pointerup", "touchend", "click", "keydown"]) {
  window.addEventListener(event, playMusic, { capture: false, passive: true });
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) music.pause();
  else playMusic();
});
window.addEventListener("pageshow", playMusic);
playMusic();
