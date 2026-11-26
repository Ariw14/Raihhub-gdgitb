const login = document.querySelector("#login");
const overview = document.querySelector("#overview");
const feedback = document.querySelector("#feedback");
const logout = document.querySelector("#logout");
const scheduleForm = document.querySelector("#schedule-form");
const number = new Intl.NumberFormat("id-ID");
const date = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});
let token = "";

function resetSession() {
  token = "";
  login.hidden = false;
  overview.hidden = true;
  logout.hidden = true;
}

async function request(path, { method = "GET", body } = {}) {
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";
  const response = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await response.json();
  if (!response.ok) {
    if (path !== "/admin/login" && (response.status === 401 || response.status === 403)) resetSession();
    throw new Error(data.error || "Permintaan gagal.");
  }
  return data;
}

function fillStats(id, entries) {
  document.querySelector(id).replaceChildren(...entries.map(([label, value]) => {
    const cell = document.createElement("div");
    const title = document.createElement("dt");
    title.textContent = label;
    const count = document.createElement("dd");
    count.textContent = number.format(value ?? 0);
    cell.append(title, count);
    return cell;
  }));
}

function localTime(schedule) {
  const match = /^([0-5]?\d) ([01]?\d|2[0-3]) \* \* \*$/.exec(schedule);
  if (!match) return "";
  const hour = String((Number(match[2]) + 7) % 24).padStart(2, "0");
  return `${hour}:${match[1].padStart(2, "0")}`;
}

function nextRun(time) {
  const [hour, minute] = time.split(":").map(Number);
  const now = Date.now();
  const dayMs = 86_400_000;
  const utcHour = (hour + 17) % 24;
  const today = Math.floor(now / dayMs) * dayMs;
  const next = today + (utcHour * 60 + minute) * 60_000;
  return date.format(new Date(next > now ? next : next + dayMs));
}

function runStatus(run) {
  if (!run.finished_at) return "Berjalan";
  if (run.note?.startsWith("fatal:")) return "Gagal";
  if (run.errors || /time_budget_reached|expire_failed/.test(run.note ?? "")) return "Sebagian";
  return "Selesai";
}

async function refreshOverview() {
  const data = await request("/admin/api/overview");
  const time = localTime(data.job?.schedule || "");
  scheduleForm.elements.time.value = time;
  document.querySelector("#schedule-status").textContent = data.job
    ? `${data.job.active ? "Aktif" : "Nonaktif"} · ${time ? `Setiap hari pukul ${time} WIB` : data.job.schedule}`
    : "Job Supabase Cron belum dipasang.";
  if (data.job?.active && time) {
    document.querySelector("#schedule-status").append(` · Berikutnya ${nextRun(time)} WIB`);
  }
  fillStats("#users", [
    ["Total akun", data.accounts], ["Akun baru (7 hari)", data.newAccounts], ["Profil dibuat", data.profiles],
    ["Aktif hari ini", data.activity.today], ["Aktif 7 hari", data.activity.week], ["Aktif 30 hari", data.activity.month],
  ]);
  fillStats("#opportunities", [
    ["Beasiswa", data.opportunities.beasiswa], ["Magang", data.opportunities.magang], ["Lomba", data.opportunities.lomba],
  ]);
  document.querySelector("#runs").replaceChildren(...data.runs.map((run) => {
    const row = document.createElement("tr");
    for (const value of [date.format(new Date(run.started_at)), runStatus(run), run.pages, run.extracted, run.errors]) {
      const cell = row.insertCell();
      cell.textContent = value;
    }
    return row;
  }));
  login.hidden = true;
  overview.hidden = false;
  logout.hidden = false;
}

async function handle(button, progress, action) {
  button.disabled = true;
  feedback.textContent = progress;
  try {
    feedback.textContent = (await action()) || "";
  } catch (error) {
    feedback.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

document.querySelector("#login-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  void handle(event.submitter, "Memeriksa akun…", async () => {
    const result = await request("/admin/login", { method: "POST", body: Object.fromEntries(new FormData(form)) });
    token = result.token;
    form.reset();
    await refreshOverview();
  });
});

scheduleForm.addEventListener("submit", (event) => {
  event.preventDefault();
  void handle(event.submitter, "Menyimpan jadwal…", async () => {
    await request("/admin/api/schedule", { method: "PUT", body: { time: scheduleForm.elements.time.value } });
    await refreshOverview();
    return "Jadwal harian tersimpan.";
  });
});

document.querySelector("#run").addEventListener("click", (event) => {
  void handle(event.currentTarget, "Memulai crawl…", async () => {
    const result = await request("/admin/api/run", { method: "POST" });
    await refreshOverview();
    if (result.status === "partial") return "Crawl selesai sebagian. Periksa riwayat.";
    return result.message || "Crawl selesai.";
  });
});
logout.addEventListener("click", () => {
  resetSession();
  feedback.textContent = "";
});
