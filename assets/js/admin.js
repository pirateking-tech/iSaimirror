import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const authSection = document.getElementById("authSection");
const dashboardSection = document.getElementById("dashboardSection");
const authStatus = document.getElementById("authStatus");
const adminStatus = document.getElementById("adminStatus");

const loginForm = document.getElementById("loginForm");
const logoutBtn = document.getElementById("logoutBtn");
const movieForm = document.getElementById("movieForm");
const clearFormBtn = document.getElementById("clearFormBtn");
const saveSmartlinkBtn = document.getElementById("saveSmartlinkBtn");
const smartlinkUrlInput = document.getElementById("smartlinkUrlInput");
const adminMoviesList = document.getElementById("adminMoviesList");

async function loadSavedSmartlink() {
  const { data } = await supabase
    .from("site_monetization")
    .select("smartlink_url")
    .eq("id", 1)
    .maybeSingle();

  const saved = data?.smartlink_url || localStorage.getItem("isaidon_smartlink_url") || "";
  smartlinkUrlInput.value = saved;
}

async function saveSmartlink(url) {
  const trimmed = (url || "").trim();
  if (trimmed && !trimmed.startsWith("https://")) {
    adminStatus.textContent = "Smartlink URL must start with https://";
    return false;
  }

  localStorage.setItem("isaidon_smartlink_url", trimmed);
  const { error } = await supabase.from("site_monetization").upsert({
    id: 1,
    smartlink_url: trimmed || null,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    adminStatus.textContent = `Saved locally (Supabase error: ${error.message})`;
    return false;
  }
  adminStatus.textContent = "Smartlink URL saved.";
  return true;
}

async function loadMovies() {
  const { data: movies } = await supabase
    .from("movies")
    .select("*")
    .order("created_at", { ascending: false });

  if (!movies || !movies.length) {
    adminMoviesList.innerHTML = `<p class="muted">No movies published yet.</p>`;
    return;
  }

  adminMoviesList.innerHTML = movies
    .map(
      (m) => `
    <div class="movie-row">
      <div>
        <strong>${m.title}</strong>
        <span class="muted"> — ${m.category || ""} ${m.year ? "(" + m.year + ")" : ""}</span>
      </div>
      <button type="button" class="btn btn-secondary" data-delete-id="${m.id}">Delete</button>
    </div>`
    )
    .join("");

  adminMoviesList.querySelectorAll("[data-delete-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await supabase.from("movies").delete().eq("id", btn.dataset.deleteId);
      await loadMovies();
    });
  });
}

async function showDashboard() {
  authSection.classList.add("hidden");
  dashboardSection.classList.remove("hidden");
  await Promise.all([loadSavedSmartlink(), loadMovies()]);
}

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authStatus.textContent = "Signing in...";
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    authStatus.textContent = error.message;
    return;
  }
  authStatus.textContent = "";
  await showDashboard();
});

logoutBtn.addEventListener("click", async () => {
  await supabase.auth.signOut();
  dashboardSection.classList.add("hidden");
  authSection.classList.remove("hidden");
});

saveSmartlinkBtn.addEventListener("click", async () => {
  await saveSmartlink(smartlinkUrlInput.value);
});

clearFormBtn.addEventListener("click", () => {
  const keepSmartlink = smartlinkUrlInput.value;
  movieForm.reset();
  smartlinkUrlInput.value = keepSmartlink;
  adminStatus.textContent = "";
});

movieForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  adminStatus.textContent = "Publishing...";
  const smartlinkVal = smartlinkUrlInput.value.trim();

  if (smartlinkVal) {
    await saveSmartlink(smartlinkVal);
  }

  const { error } = await supabase.from("movies").insert({
    title: document.getElementById("movieTitleInput").value.trim(),
    category: document.getElementById("movieCategoryInput").value.trim() || null,
    poster_url: document.getElementById("moviePosterInput").value.trim() || null,
    stream_url: document.getElementById("movieStreamInput").value.trim(),
    description: document.getElementById("movieDescriptionInput").value.trim() || null,
    year: Number(document.getElementById("movieYearInput").value) || null,
    smartlink_url: smartlinkVal || null,
  });

  if (error) {
    adminStatus.textContent = `Error: ${error.message}`;
    return;
  }

  movieForm.reset();
  smartlinkUrlInput.value = smartlinkVal;
  adminStatus.textContent = "Movie published.";
  await loadMovies();
});

(async () => {
  const { data } = await supabase.auth.getSession();
  if (data?.session) {
    await showDashboard();
  }
})();
