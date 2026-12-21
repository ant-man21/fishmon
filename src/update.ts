// Keeps a home-screen install up to date. iPhone home-screen apps hold on to
// the old page, so when the app opens or comes back to the front it asks for
// index.html afresh and compares the game script it names with the one running.
// If there is a newer build it reloads, but only while a menu is showing.
const SCRIPT = /assets\/index-[\w-]+\.js/;

export function watchForUpdates(canReload: () => boolean): void {
  const running = [...document.scripts].map((s) => s.src).find((src) => SCRIPT.test(src));
  if (!running) return; // the dev server: nothing to compare
  let newer = false;
  const reload = () => { if (newer && canReload()) location.reload(); };
  const check = async () => {
    if (!newer) {
      try {
        const latest = (await (await fetch(`./index.html?v=${Date.now()}`, { cache: 'no-store' })).text()).match(SCRIPT)?.[0];
        newer = !!latest && !running.includes(latest);
      } catch { /* offline: keep playing */ }
    }
    reload();
  };
  void check();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void check(); });
  setInterval(reload, 2000);
}
