import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function triggerDownloadWithSmartlink(downloadUrl, smartlinkUrl) {
  if (smartlinkUrl && smartlinkUrl.startsWith("https://")) {
    window.open(smartlinkUrl, "_blank", "noopener,noreferrer");
  }
  if (downloadUrl) {
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.setAttribute("download", "");
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
}

async function getSmartlinkUrl() {
  const { data } = await supabase
    .from("site_monetization")
    .select("smartlink_url")
    .eq("id", 1)
    .maybeSingle();
  return data?.smartlink_url || localStorage.getItem("isaidon_smartlink_url") || "";
}

async function initHome() {
  const grid = document.getElementById("moviesGrid");
  const searchInput = document.getElementById("searchInput");
  if (!grid) return;

  const { data: movies, error } = await supabase
    .from("movies")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !movies) {
    grid.innerHTML = `<p class="muted">Configure Supabase credentials in assets/js/config.js to load movies.</p>`;
    return;
  }

  const render = (items) => {
    if (!items.length) {
      grid.innerHTML = `<p class="muted">No movies found.</p>`;
      return;
    }
    grid.innerHTML = items
      .map(
        (m) => `
      <article class="movie-card" data-open-id="${m.id}" role="link" tabindex="0">
        <div class="poster-wrap">
          <img class="movie-poster" src="${m.poster_url || ""}" alt="${m.title}" onerror="this.style.opacity=0.25" />
        </div>
        <div class="movie-body">
          <h3>${m.title}</h3>
          <span class="muted movie-meta">${m.category || ""} ${m.year ? "• " + m.year : ""}</span>
        </div>
      </article>`
      )
      .join("");

    grid.querySelectorAll("[data-open-id]").forEach((card) => {
      const go = () => {
        const id = card.getAttribute("data-open-id");
        window.location.href = `iSaidon.streaming.html?id=${encodeURIComponent(id)}`;
      };
      card.addEventListener("click", go);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          go();
        }
      });
    });
  };

  render(movies);

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      const q = searchInput.value.toLowerCase().trim();
      render(
        movies.filter(
          (m) =>
            (m.title || "").toLowerCase().includes(q) ||
            (m.category || "").toLowerCase().includes(q)
        )
      );
    });
  }
}

async function initStreaming() {
  const playerBox = document.getElementById("playerBox");
  if (!playerBox) return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  const titleEl = document.getElementById("movieTitle");
  const categoryEl = document.getElementById("movieCategory");
  const metaEl = document.getElementById("movieMeta");
  const descEl = document.getElementById("movieDescription");
  const downloadBtn = document.getElementById("downloadBtn");

  if (!id) return;

  const [movieRes, globalSmartlink] = await Promise.all([
    supabase.from("movies").select("*").eq("id", id).maybeSingle(),
    getSmartlinkUrl(),
  ]);

  const movie = movieRes.data;
  if (!movie) {
    titleEl.textContent = "Movie not found";
    return;
  }

  categoryEl.textContent = (movie.category || "MOVIE").toUpperCase();
  titleEl.textContent = movie.title;
  metaEl.textContent = movie.year ? `Release year: ${movie.year}` : "";
  descEl.textContent = movie.description || "";

  if (movie.stream_url) {
    playerBox.innerHTML = `<iframe src="${movie.stream_url}" allowfullscreen allow="autoplay; encrypted-media"></iframe>`;
    downloadBtn.classList.remove("hidden");
    const activeSmartlink = movie.smartlink_url || globalSmartlink || "";
    downloadBtn.addEventListener("click", () => {
      triggerDownloadWithSmartlink(movie.stream_url, activeSmartlink);
    });
  }
}

initHome();
initStreaming();
