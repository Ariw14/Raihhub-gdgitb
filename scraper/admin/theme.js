// Dimuat sinkron di <head> agar tema terpasang sebelum render (tanpa kedip).
(function () {
  try {
    var saved = localStorage.getItem("raihhub-admin-theme");
    var dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  } catch (e) {
    document.documentElement.dataset.theme = "light";
  }
})();
