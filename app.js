const API_BASE = "https://dragonball-api.com/api/characters";
const FAVORITES_KEY = "db_favorites_v1";

const grid = document.getElementById("grid");
const statusEl = document.getElementById("status");
const pageInfo = document.getElementById("pageInfo");

const btnFirst = document.getElementById("btnFirst");
const btnPrev  = document.getElementById("btnPrev");
const btnNext  = document.getElementById("btnNext");
const btnLast  = document.getElementById("btnLast");

let currentPage = 1;
let totalPages = 1;

// ---- Favoritos (LocalStorage) ----
function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(arr);
  } catch {
    return new Set();
  }
}

function saveFavorites(favSet) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favSet]));
}

let favorites = loadFavorites();

// ---- Fetch + render ----
async function fetchCharacters(page = 1) {
  statusEl.textContent = "Cargando...";
  grid.innerHTML = "";

  try {
    const url = new URL(API_BASE);
    url.searchParams.set("page", page.toString());

    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();

    // La API devuelve paginación (normalmente: items, meta, links)
    // Ajustamos de forma defensiva por si cambia el formato.
    const items = data.items ?? data.results ?? data ?? [];
    const meta = data.meta ?? {};
    currentPage = meta.currentPage ?? page;
    totalPages  = meta.totalPages ?? 1;

    renderCharacters(items);
    updatePaginationUI();

    statusEl.textContent = `Mostrando ${items.length} personajes`;
  } catch (err) {
    console.error(err);
    statusEl.textContent = "Error cargando datos. Intenta nuevamente.";
    grid.innerHTML = `<div class="badge">No se pudo cargar la API.</div>`;
  }
}

function renderCharacters(items) {
  if (!Array.isArray(items) || items.length === 0) {
    grid.innerHTML = `<div class="badge">No hay personajes para mostrar.</div>`;
    return;
  }

  const fragment = document.createDocumentFragment();

  items.forEach((ch) => {
    const id = ch.id;
    const name = ch.name ?? "Sin nombre";
    const race = ch.race ?? "Desconocido";
    const gender = ch.gender ?? "Desconocido";

    // Algunas APIs usan image / thumbnail / etc.
    const img = ch.image ?? ch.avatar ?? ch.thumbnail ?? "";

    const card = document.createElement("article");
    card.className = "card";

    const imgEl = document.createElement("img");
    imgEl.alt = name;
    imgEl.src = img || "https://via.placeholder.com/400x500?text=No+Image";
    imgEl.loading = "lazy";

    const body = document.createElement("div");
    body.className = "card-body";

    const nameRow = document.createElement("div");
    nameRow.className = "name-row";

    const h3 = document.createElement("h3");
    h3.className = "character-name";
    h3.textContent = name;

    const favBtn = document.createElement("button");
    favBtn.className = "fav-btn";
    favBtn.type = "button";
    favBtn.setAttribute("aria-label", "Marcar como favorito");

    const heart = document.createElement("span");
    heart.className = "heart";
    heart.textContent = "♥"; // corazón

    const isFav = favorites.has(id);
    if (isFav) favBtn.classList.add("is-fav");

    favBtn.appendChild(heart);

    favBtn.addEventListener("click", () => {
      toggleFavorite(id, favBtn);
    });

    nameRow.appendChild(h3);
    nameRow.appendChild(favBtn);

    const meta = document.createElement("div");
    meta.className = "meta";

    const raceBadge = document.createElement("span");
    raceBadge.className = "badge";
    raceBadge.textContent = `Raza: ${race}`;

    const genderBadge = document.createElement("span");
    genderBadge.className = "badge";
    genderBadge.textContent = `Género: ${gender}`;

    meta.appendChild(raceBadge);
    meta.appendChild(genderBadge);

    body.appendChild(nameRow);
    body.appendChild(meta);

    card.appendChild(imgEl);
    card.appendChild(body);

    fragment.appendChild(card);
  });

  grid.appendChild(fragment);
}

// ---- Favoritos toggle ----
function toggleFavorite(id, buttonEl) {
  if (favorites.has(id)) {
    favorites.delete(id);
    buttonEl.classList.remove("is-fav");
  } else {
    favorites.add(id);
    buttonEl.classList.add("is-fav");
  }
  saveFavorites(favorites);
}

// ---- Paginación UI ----
function updatePaginationUI() {
  pageInfo.textContent = `Página ${currentPage} de ${totalPages}`;

  btnFirst.disabled = currentPage <= 1;
  btnPrev.disabled  = currentPage <= 1;
  btnNext.disabled  = currentPage >= totalPages;
  btnLast.disabled  = currentPage >= totalPages;
}

// ---- Eventos ----
btnFirst.addEventListener("click", () => fetchCharacters(1));
btnPrev.addEventListener("click",  () => fetchCharacters(Math.max(1, currentPage - 1)));
btnNext.addEventListener("click",  () => fetchCharacters(Math.min(totalPages, currentPage + 1)));
btnLast.addEventListener("click",  () => fetchCharacters(totalPages));

// Carga inicial
fetchCharacters(1);
