// =========================================================
// Deck navigation
// =========================================================
const cards = Array.from(document.querySelectorAll(".card"));
const maxLength = cards.length - 1; // last card is the "bug" easter egg
const LAST_REAL_PAGE = maxLength - 1; // "Fin."
let currentIndex = 0;

const pageCount = document.getElementById("page-count");
const currentChapter = document.getElementById("current-chapter");
const prevBtn = document.getElementById("prev-btn");
const chapterButtons = Array.from(document.querySelectorAll(".chapters [data-goto]"));

const pad = (n) => String(n).padStart(2, "0");

function initZIndex() {
  cards.forEach((card, index) => {
    card.style.zIndex = cards.length - index;
  });
}

function updateUI() {
  const card = cards[currentIndex];

  // Chrome follows the current page's theme
  document.body.dataset.theme = card.dataset.theme;

  cards.forEach((c, i) => {
    const isCurrent = i === currentIndex;
    c.classList.toggle("is-current", isCurrent);
    c.inert = !isCurrent; // keep keyboard focus on the visible page
  });

  // Page counter (the bug page gets an "impossible" number on purpose)
  pageCount.textContent = `${pad(currentIndex)} / ${pad(LAST_REAL_PAGE)}`;
  currentChapter.textContent = card.getAttribute("aria-label");

  // Chapter nav highlight (Fin highlights nothing)
  chapterButtons.forEach((btn) => {
    if (Number(btn.dataset.goto) === currentIndex) {
      btn.setAttribute("aria-current", "page");
    } else {
      btn.removeAttribute("aria-current");
    }
  });

  prevBtn.disabled = currentIndex === 0;
}

function goTo(index) {
  index = Math.max(0, Math.min(maxLength, index));
  cards.forEach((card, i) => card.classList.toggle("flipped", i < index));
  currentIndex = index;
  updateUI();
}

function goPrev() {
  if (currentIndex > 0) goTo(currentIndex - 1);
}

function goNext() {
  if (currentIndex < maxLength) goTo(currentIndex + 1);
}

function resetDeck() {
  goTo(0);
}

// Any element with data-goto="n" jumps to that page
document.addEventListener("click", (e) => {
  const target = e.target.closest("[data-goto]");
  if (target) goTo(Number(target.dataset.goto));
});

// Keyboard: arrow keys / PageUp / PageDown (ignored while typing in the form)
document.addEventListener("keydown", (e) => {
  if (e.target.closest("input, textarea, select, [contenteditable]")) return;
  if (e.key === "ArrowRight" || e.key === "PageDown") {
    e.preventDefault();
    goNext();
  } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
    e.preventDefault();
    goPrev();
  }
});

// Touch: horizontal swipe flips pages
let touchStartX = 0;
let touchStartY = 0;
document.addEventListener(
  "touchstart",
  (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  },
  { passive: true }
);
document.addEventListener(
  "touchend",
  (e) => {
    if (e.target.closest("form")) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      dx < 0 ? goNext() : goPrev();
    }
  },
  { passive: true }
);

initZIndex();
updateUI();

// =========================================================
// Projects (loaded from projects.json)
// Optional per-project field: "image": "path/to/screenshot.jpg"
// =========================================================
let projects = [];
let featuredIndex = 0;

const escapeHTML = (str = "") =>
  String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const isIOS = (p) => p.link.includes("apps.apple.com");

const arrowIcon =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>';

function ctaHTML(p) {
  const text = isIOS(p) ? "Download on the App Store" : "View project";
  return `<a class="btn-accent mono" href="${escapeHTML(p.link)}" target="_blank" rel="noopener">${text} ${arrowIcon}</a>`;
}

function initials(name) {
  return name
    .split(/[\s:]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

function renderFeature(animate) {
  const feature = document.getElementById("project-feature");
  const p = projects[featuredIndex];
  if (!feature || !p) return;

  const media = p.image
    ? `<img src="${escapeHTML(p.image)}" alt="Screenshot of ${escapeHTML(p.name)}" loading="lazy" />`
    : `<span class="feature-initials" aria-hidden="true">${escapeHTML(initials(p.name))}</span>`;

  feature.innerHTML = `
    <div class="feature-media">${media}</div>
    <h3 class="feature-name">${escapeHTML(p.name)}</h3>
    <p class="feature-tech">${escapeHTML(p.tech)}</p>
    <p class="feature-desc">${escapeHTML(p.description)}</p>
    ${ctaHTML(p)}
  `;

  if (animate) {
    feature.classList.remove("swap");
    void feature.offsetWidth; // restart the animation
    feature.classList.add("swap");
  }
}

function renderList() {
  const list = document.getElementById("projects-container");
  if (!list) return;

  list.innerHTML = projects
    .map((p, i) => {
      const active = i === featuredIndex;
      return `
        <li class="${active ? "is-open" : ""}">
          <button type="button" class="project-row ${active ? "is-active" : ""}" data-index="${i}" aria-pressed="${active}">
            <span class="row-num">${pad(i + 1)}</span>
            <span class="row-main">
              <span class="row-name">${escapeHTML(p.name)}</span>
              <span class="row-tech">${escapeHTML(p.tech)}</span>
            </span>
            <span class="row-kind">${isIOS(p) ? "iOS" : "Web"}</span>
          </button>
          <div class="row-detail">
            <p>${escapeHTML(p.description)}</p>
            ${ctaHTML(p)}
          </div>
        </li>`;
    })
    .join("");
}

function selectProject(index) {
  if (index === featuredIndex) return;
  featuredIndex = index;
  renderList();
  renderFeature(true);
  // Keep keyboard focus on the row that was chosen
  document.querySelector(`.project-row[data-index="${index}"]`)?.focus();
}

document.addEventListener("click", (e) => {
  const row = e.target.closest(".project-row");
  if (row) selectProject(Number(row.dataset.index));
});

async function loadProjects() {
  try {
    const response = await fetch("./projects.json");
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const data = await response.json();
    projects = data.Projects || [];
    renderList();
    renderFeature(false);
  } catch (error) {
    console.error("Error loading projects:", error);
  }
}

document.addEventListener("DOMContentLoaded", loadProjects);
