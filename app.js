const STORAGE_KEY = "resarch.references.v1";

const sampleReferences = [
  {
    id: crypto.randomUUID(),
    title: "Therme Vals",
    url: "https://en.wikipedia.org/wiki/Therme_Vals",
    type: "Project",
    year: "1996",
    tags: ["stone", "light", "atmosphere", "spa"],
    notes: "A benchmark for material calm, sequence, and how light can make weight feel soft.",
    createdAt: Date.now() - 300000,
  },
  {
    id: crypto.randomUUID(),
    title: "Lina Bo Bardi — SESC Pompéia",
    url: "https://en.wikipedia.org/wiki/SESC_Pomp%C3%A9ia",
    type: "Project",
    year: "1982",
    tags: ["reuse", "community", "concrete"],
    notes: "Useful when thinking about roughness, adaptation, and social generosity in architecture.",
    createdAt: Date.now() - 200000,
  },
  {
    id: crypto.randomUUID(),
    title: "Brick screen detail",
    url: "",
    type: "Detail",
    year: "",
    tags: ["brick", "screen", "ventilation", "shadow"],
    notes: "Collect examples of porous façades that soften climate without losing presence.",
    createdAt: Date.now() - 100000,
  },
];

const form = document.getElementById("referenceForm");
const cards = document.getElementById("cards");
const countLabel = document.getElementById("countLabel");
const tagStrip = document.getElementById("tagStrip");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");
const sortSelect = document.getElementById("sortSelect");
const seedButton = document.getElementById("seedButton");
const clearButton = document.getElementById("clearButton");
const cardTemplate = document.getElementById("cardTemplate");

const state = {
  references: loadReferences(),
  activeTag: "all",
};

function loadReferences() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveReferences() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.references));
}

function normalizeTags(value) {
  return value
    .split(",")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);
}

function fillTypeFilter() {
  const types = Array.from(new Set(state.references.map((item) => item.type))).sort();
  typeFilter.innerHTML = '<option value="all">All types</option>';
  types.forEach((type) => {
    const option = document.createElement("option");
    option.value = type;
    option.textContent = type;
    typeFilter.appendChild(option);
  });
}

function renderTags(filteredRefs) {
  const tags = Array.from(new Set(state.references.flatMap((item) => item.tags))).sort();
  tagStrip.innerHTML = "";

  if (!tags.length) return;

  const allButton = buildTagChip("all", `All tags (${filteredRefs.length})`);
  tagStrip.appendChild(allButton);

  tags.forEach((tag) => {
    tagStrip.appendChild(buildTagChip(tag, tag));
  });
}

function buildTagChip(value, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `tag-chip ${state.activeTag === value ? "active" : ""}`;
  button.textContent = label;
  button.addEventListener("click", () => {
    state.activeTag = value;
    render();
  });
  return button;
}

function getFilteredReferences() {
  const search = searchInput.value.trim().toLowerCase();
  const type = typeFilter.value;

  let list = [...state.references];

  if (type !== "all") {
    list = list.filter((item) => item.type === type);
  }

  if (state.activeTag !== "all") {
    list = list.filter((item) => item.tags.includes(state.activeTag));
  }

  if (search) {
    list = list.filter((item) => {
      const haystack = [item.title, item.notes, item.type, item.year, ...item.tags]
        .join(" ")
        .toLowerCase();
      return haystack.includes(search);
    });
  }

  switch (sortSelect.value) {
    case "oldest":
      list.sort((a, b) => a.createdAt - b.createdAt);
      break;
    case "title":
      list.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case "newest":
    default:
      list.sort((a, b) => b.createdAt - a.createdAt);
  }

  return list;
}

function renderCards(list) {
  cards.innerHTML = "";
  emptyState.hidden = list.length > 0;

  list.forEach((item) => {
    const node = cardTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector(".card-type").textContent = item.type;
    node.querySelector("h3").textContent = item.title;
    node.querySelector(".card-meta").textContent = [item.year, item.tags.join(" · ")]
      .filter(Boolean)
      .join(" — ");
    node.querySelector(".card-notes").textContent = item.notes || "No notes yet.";

    const link = node.querySelector(".card-link");
    if (item.url) {
      link.href = item.url;
      link.textContent = "Open reference ↗";
    } else {
      link.remove();
    }

    const tagsEl = node.querySelector(".card-tags");
    item.tags.forEach((tag) => {
      const chip = document.createElement("span");
      chip.className = "card-tag";
      chip.textContent = tag;
      tagsEl.appendChild(chip);
    });

    node.querySelector(".delete-button").addEventListener("click", () => {
      state.references = state.references.filter((ref) => ref.id !== item.id);
      saveReferences();
      fillTypeFilter();
      render();
    });

    cards.appendChild(node);
  });
}

function render() {
  fillTypeFilter();
  const filtered = getFilteredReferences();
  countLabel.textContent = `${filtered.length} reference${filtered.length === 1 ? "" : "s"}`;
  renderTags(filtered);
  renderCards(filtered);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);

  const reference = {
    id: crypto.randomUUID(),
    title: String(data.get("title") || "").trim(),
    url: String(data.get("url") || "").trim(),
    type: String(data.get("type") || "Project").trim(),
    year: String(data.get("year") || "").trim(),
    tags: normalizeTags(String(data.get("tags") || "")),
    notes: String(data.get("notes") || "").trim(),
    createdAt: Date.now(),
  };

  if (!reference.title) return;

  state.references.unshift(reference);
  saveReferences();
  form.reset();
  state.activeTag = "all";
  render();
});

[searchInput, typeFilter, sortSelect].forEach((element) => {
  element.addEventListener("input", render);
  element.addEventListener("change", render);
});

seedButton.addEventListener("click", () => {
  state.references = [...sampleReferences, ...state.references];
  saveReferences();
  render();
});

clearButton.addEventListener("click", () => {
  const confirmed = window.confirm("Clear all locally stored prototype references in this browser?");
  if (!confirmed) return;
  state.references = [];
  saveReferences();
  state.activeTag = "all";
  render();
});

render();
