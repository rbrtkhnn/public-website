// Light or dark: follows the device until the visitor presses the switch. Runs in <head>, before the first paint.
// Only a choice that differs from the device is stored (localStorage "theme"); named in the privacy policy.
(() => {
  const root = document.documentElement, device = matchMedia("(prefers-color-scheme: dark)");
  const system = () => device.matches ? "dark" : "light";
  let choice = null;
  const read = () => { try { const t = localStorage.getItem("theme"); choice = t === "dark" || t === "light" ? t : null; } catch {} };
  const bar = document.head.appendChild(Object.assign(document.createElement("meta"), { name: "theme-color" }));  // the phone browser's own bar
  const show = () => {
    root.dataset.theme = choice ?? system();
    bar.content = root.dataset.theme === "dark" ? "#000" : "#fff";  // --bg in style.css
    dispatchEvent(new Event("theme"));  // the games repaint on it
  };
  read(); show();
  device.addEventListener("change", show);
  addEventListener("storage", () => { read(); show(); });                       // another tab
  addEventListener("pageshow", e => { if (e.persisted) { read(); show(); } });  // back button
  const close = () => document.getElementById("menu")?.hidePopover?.();  // a menu left open would cover the page
  addEventListener("pagehide", close); matchMedia("(min-width: 800px)").addEventListener("change", close);
  document.addEventListener("click", e => {
    if (!e.target.closest("#theme")) return;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    choice = next === system() ? null : next;
    try { if (choice) localStorage.setItem("theme", choice); else localStorage.removeItem("theme"); } catch {}
    show();
  });
})();
