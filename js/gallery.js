/* Galería de categoría: carga el JSON de productos, aplica filtros por grupo,
   pagina en lotes y muestra un lightbox con navegación. Sin dependencias. */
(function () {
  const WHATSAPP_NUMBER = "573195648400";
  const root = document.getElementById("gallery-root");
  if (!root) return;

  const category = root.dataset.category;
  const BATCH = 24;

  let allItems = [];
  let filtered = [];
  let visibleCount = 0;
  let activeGroup = "all";

  const grid = document.getElementById("product-grid");
  const filtersRow = document.getElementById("filters-row");
  const filterCount = document.getElementById("filter-count");
  const loadMoreBtn = document.getElementById("load-more");
  const loadMoreWrap = document.getElementById("load-more-wrap");
  const emptyState = document.getElementById("empty-state");
  const metaCount = document.getElementById("cat-meta-count");

  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbCaption = document.getElementById("lightbox-caption");
  const lbId = document.getElementById("lightbox-id");
  const lbWa = document.getElementById("lightbox-wa");
  const lbClose = document.getElementById("lightbox-close");
  const lbPrev = document.getElementById("lightbox-prev");
  const lbNext = document.getElementById("lightbox-next");
  let lbIndex = -1;

  function waLink(caption, id) {
    const text = `Hola, vi el ${caption} (ref. ${id}) en el catálogo de Technodomus AF y quiero más información.`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  }

  function buildFilters(groups) {
    if (groups.length <= 1) {
      filtersRow.style.display = "none";
      return;
    }
    const allPill = document.createElement("button");
    allPill.className = "filter-pill active";
    allPill.textContent = "Todos";
    allPill.dataset.group = "all";
    filtersRow.appendChild(allPill);

    groups.forEach((g) => {
      const pill = document.createElement("button");
      pill.className = "filter-pill";
      pill.textContent = g;
      pill.dataset.group = g;
      filtersRow.appendChild(pill);
    });

    filtersRow.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-pill");
      if (!btn) return;
      filtersRow.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      activeGroup = btn.dataset.group;
      applyFilter();
    });
  }

  function applyFilter() {
    filtered = activeGroup === "all" ? allItems.slice() : allItems.filter((it) => it.group === activeGroup);
    visibleCount = 0;
    grid.innerHTML = "";
    filterCount.textContent = `${filtered.length} pieza${filtered.length === 1 ? "" : "s"}`;
    if (filtered.length === 0) {
      emptyState.style.display = "block";
      loadMoreWrap.style.display = "none";
      return;
    }
    emptyState.style.display = "none";
    renderNextBatch();
  }

  function cardTemplate(item, i) {
    const card = document.createElement("div");
    card.className = "product-card";
    card.style.animationDelay = (i % BATCH) * 22 + "ms";
    card.innerHTML = `
      <div class="product-thumb">
        <img src="${item.img}" alt="${item.caption}" loading="lazy" width="400" height="400">
        <div class="product-zoom">
          <svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
        </div>
      </div>
      <div class="product-info">
        <span class="product-caption">${item.caption}</span>
        <span class="product-id">${item.id}</span>
      </div>`;
    card.addEventListener("click", () => openLightbox(filtered.indexOf(item)));
    return card;
  }

  function renderNextBatch() {
    const next = filtered.slice(visibleCount, visibleCount + BATCH);
    next.forEach((item, i) => grid.appendChild(cardTemplate(item, i)));
    visibleCount += next.length;
    loadMoreWrap.style.display = visibleCount < filtered.length ? "flex" : "none";
  }

  function openLightbox(index) {
    lbIndex = index;
    updateLightbox();
    lightbox.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function updateLightbox() {
    const item = filtered[lbIndex];
    if (!item) return;
    lbImg.src = item.img;
    lbImg.alt = item.caption;
    lbCaption.textContent = item.caption;
    lbId.textContent = item.id;
    lbWa.href = waLink(item.caption, item.id);
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    document.body.style.overflow = "";
  }

  function step(delta) {
    if (!filtered.length) return;
    lbIndex = (lbIndex + delta + filtered.length) % filtered.length;
    updateLightbox();
  }

  lbClose.addEventListener("click", closeLightbox);
  lbPrev.addEventListener("click", () => step(-1));
  lbNext.addEventListener("click", () => step(1));
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });

  loadMoreBtn.addEventListener("click", renderNextBatch);

  function loadData() {
    const inline = document.getElementById("product-data");
    if (inline && inline.textContent.trim()) {
      try {
        return Promise.resolve(JSON.parse(inline.textContent));
      } catch (e) {
        console.error("No se pudo leer product-data embebido", e);
      }
    }
    return fetch(`data/${category}.json`).then((r) => r.json());
  }

  loadData()
    .then((data) => {
      allItems = data.items.slice().sort((a, b) => a.order - b.order);
      metaCount.textContent = `${allItems.length} piezas disponibles`;
      buildFilters(data.groups);
      applyFilter();
    })
    .catch((err) => {
      grid.innerHTML = `<p class="empty-state">No pudimos cargar el catálogo. Refresca la página.</p>`;
      console.error(err);
    });
})();
