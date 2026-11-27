const toastEl = document.getElementById("toast");
const shellEl = document.getElementById("app-shell");
const navToggleEl = document.querySelector('[data-action="nav-toggle"]');
const tipEl = document.getElementById("chart-tip");

function toast(message, tone = "ok") {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.dataset.tone = tone;
  toastEl.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (toastEl.hidden = true), 3500);
}

function setNavOpen(open) {
  if (!shellEl) return;
  shellEl.dataset.navOpen = open ? "true" : "false";
  if (navToggleEl) navToggleEl.setAttribute("aria-expanded", open ? "true" : "false");
}

async function api(url, body) {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) location.href = "/admin/login";
    return { ok: res.ok, data };
  } catch {
    return { ok: false, data: { error: "Koneksi bermasalah" } };
  }
}

const reloadSoon = () => setTimeout(() => location.reload(), 900);

const actions = {
  theme() {
    const current =
      document.documentElement.dataset.theme ||
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("raihhub-admin-theme", next);
    } catch {}
  },
  "nav-toggle"() {
    setNavOpen(shellEl?.dataset.navOpen !== "true");
  },
  "nav-close"() {
    setNavOpen(false);
  },
  async "user-status"(el) {
    const activate = el.dataset.active === "true";
    if (!confirm(activate ? "Aktifkan lagi akun ini?" : "Nonaktifkan akun ini? User tidak bisa login sampai diaktifkan lagi.")) return;
    const r = await api(`/admin/api/users/${el.dataset.id}/status`, { active: activate });
    r.ok ? (toast("Status akun diperbarui"), reloadSoon()) : toast(r.data.error || "Gagal", "err");
  },
  async "user-role"(el) {
    if (!confirm(`Ubah role menjadi ${el.dataset.role}?`)) return;
    const r = await api(`/admin/api/users/${el.dataset.id}/role`, { role: el.dataset.role });
    r.ok ? (toast("Role diperbarui"), reloadSoon()) : toast(r.data.error || "Gagal", "err");
  },
  async "hide-opp"(el) {
    if (!confirm("Sembunyikan peluang ini dari web utama?")) return;
    const r = await api(`/admin/api/opportunities/${el.dataset.id}/hide`);
    r.ok ? (toast("Peluang disembunyikan"), reloadSoon()) : toast(r.data.error || "Gagal", "err");
  },
  async "scrape-now"(el) {
    el.disabled = true;
    el.textContent = "Menjalankan…";
    toast("Scraper berjalan. Proses ini bisa beberapa menit.", "warn");
    const r = await api("/admin/api/scraper/run");
    toast(
      r.ok ? r.data.message || `Selesai: ${r.data.stats?.extracted ?? 0} peluang, ${r.data.stats?.errors ?? 0} error.` : r.data.error || "Gagal",
      r.ok ? "ok" : "err",
    );
    setTimeout(() => location.reload(), 2000);
  },
  async "save-schedule"(el) {
    const form = el.closest("form");
    const interval = form.querySelector("input[name=interval]:checked")?.value;
    if (!interval) return toast("Pilih interval terlebih dahulu", "warn");
    el.disabled = true;
    const r = await api("/admin/api/scraper/settings", {
      interval_hours: Number(interval),
      cron_enabled: form.querySelector("input[name=enabled]").checked,
    });
    el.disabled = false;
    if (!r.ok) return toast(r.data.error || "Gagal menyimpan", "err");
    toast(r.data.synced ? `Tersimpan & Supabase Cron disetel ke "${r.data.schedule}"` : "Tersimpan (job Supabase Cron tidak ditemukan)", r.data.synced ? "ok" : "warn");
    reloadSoon();
  },
};

document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el || !actions[el.dataset.action]) return;
  event.preventDefault();
  actions[el.dataset.action](el);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setNavOpen(false);
});

document.addEventListener("change", (event) => {
  const input = event.target;
  if (!input.matches('input[name="interval"][data-cron-note]')) return;
  const noteEl = document.getElementById("cron-interval-note");
  if (noteEl) noteEl.textContent = input.dataset.cronNote || "";
});

function showChartTip(target, clientX, clientY) {
  if (!tipEl) return;
  const { tipLabel, tipSeries, tipValue, tipDetail } = target.dataset;
  tipEl.textContent = tipDetail || (tipSeries ? `${tipLabel} · ${tipSeries}: ${tipValue}` : `${tipLabel}: ${tipValue}`);
  tipEl.hidden = false;
  const rect = tipEl.getBoundingClientRect();
  const x = Math.min(Math.max(10, clientX + 12), window.innerWidth - rect.width - 10);
  const y = Math.max(10, clientY - rect.height - 12);
  tipEl.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
}

function hideChartTip() {
  if (tipEl) tipEl.hidden = true;
}

document.addEventListener("pointerover", (event) => {
  const target = event.target.closest(".chart [data-tip-value]");
  if (!target) return;
  showChartTip(target, event.clientX, event.clientY);
});

document.addEventListener("pointermove", (event) => {
  if (!tipEl || tipEl.hidden) return;
  const target = event.target.closest(".chart [data-tip-value]");
  if (!target) return hideChartTip();
  showChartTip(target, event.clientX, event.clientY);
});

document.addEventListener("pointerout", (event) => {
  const target = event.target.closest(".chart [data-tip-value]");
  if (!target) return;
  const next = event.relatedTarget?.closest?.(".chart [data-tip-value]");
  if (next !== target) hideChartTip();
});

document.addEventListener("focusin", (event) => {
  const target = event.target.closest(".chart [data-tip-value]");
  if (!target) return;
  const r = target.getBoundingClientRect();
  showChartTip(target, r.left + r.width / 2, r.top);
});

document.addEventListener("focusout", (event) => {
  if (event.target.closest?.(".chart [data-tip-value]")) hideChartTip();
});
