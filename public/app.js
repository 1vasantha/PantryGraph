(() => {
  "use strict";

  const state = {
    view: "browse",
    ingredients: [],       // full ingredient catalog, for the pantry autocomplete
    pantry: [],            // [{id, name}]
    hops: 1,
    maxMissing: 2,
    currentRecipeId: null,
  };

  const el = (sel) => document.querySelector(sel);
  const els = (sel) => Array.from(document.querySelectorAll(sel));

  // ---------- toast ----------
  let toastTimer;
  function toast(message, isError = false) {
    const t = el("#toast");
    t.textContent = message;
    t.classList.toggle("is-error", isError);
    t.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-visible"), 3200);
  }

  // ---------- fetch helper ----------
  async function api(path, opts = {}) {
    let res;
    try {
      res = await fetch(`/api${path}`, {
        headers: { "Content-Type": "application/json" },
        ...opts,
      });
    } catch (err) {
      throw new Error("Can't reach the server. Check your connection and try again.");
    }
    if (res.status === 503) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.message || "The database is unreachable right now.");
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.message || body.error || `Request failed (${res.status})`);
    }
    return res.json();
  }

  // ---------- view switching ----------
  function showView(name) {
    state.view = name;
    els(".view").forEach((v) => v.classList.toggle("is-active", v.id === `view-${name}`));
    els(".nav-link[data-view]").forEach((b) => b.classList.toggle("is-active", b.dataset.view === name));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  els(".nav-link[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => showView(btn.dataset.view));
  });
  el("#backBtn").addEventListener("click", () => showView(state.pantry.lastView || "browse"));

  // ---------- loading / empty / error state blocks ----------
  function stateBlock(title, body) {
    const d = document.createElement("div");
    d.className = "state-block";
    d.innerHTML = `<h3>${title}</h3><p>${body}</p>`;
    return d;
  }

  // ============================================================
  // BROWSE VIEW
  // ============================================================
  let browseDebounce;
  async function loadBrowse() {
    const grid = el("#browseResults");
    grid.innerHTML = "";
    grid.appendChild(stateBlock("Pulling cards from the drawer…", "One moment."));

    const q = el("#searchInput").value.trim();
    const cuisine = el("#cuisineFilter").value;
    const diet = el("#dietFilter").value;
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (cuisine) params.set("cuisine", cuisine);
    if (diet) params.set("diet", diet);

    try {
      const { recipes } = await api(`/recipes?${params.toString()}`);
      grid.innerHTML = "";
      if (recipes.length === 0) {
        grid.appendChild(stateBlock("No cards match that.", "Try a broader search, or clear a filter — the drawer has recipes across seven cuisines."));
        return;
      }
      recipes.forEach((r) => grid.appendChild(renderBrowseCard(r)));
    } catch (err) {
      grid.innerHTML = "";
      grid.appendChild(stateBlock("Couldn't load the drawer.", err.message));
    }
  }

  function renderBrowseCard(r) {
    const card = document.createElement("div");
    card.className = "recipe-card";
    card.tabIndex = 0;
    card.innerHTML = `
      <div class="card-eyebrow"><span>${r.cuisine || ""}</span><span>${r.difficulty || ""}</span></div>
      <h3 class="card-title">${r.name}</h3>
      <p class="card-desc">${r.description || ""}</p>
      <div class="card-meta">
        <span>⏱ ${r.prepTime + r.cookTime} min</span>
        <span>🍽 ${r.servings} servings</span>
        <span>🧾 ${r.ingredientCount} ingredients</span>
      </div>
      <div class="card-tags">${(r.diets || []).map((d) => `<span class="tag">${d}</span>`).join("")}</div>
    `;
    card.addEventListener("click", () => openDetail(r.id, "browse"));
    card.addEventListener("keydown", (e) => { if (e.key === "Enter") openDetail(r.id, "browse"); });
    return card;
  }

  async function loadFilterOptions() {
    // Cuisines & diets come from live recipe data, not hardcoded lists.
    try {
      const { recipes } = await api("/recipes");
      const cuisines = [...new Set(recipes.map((r) => r.cuisine).filter(Boolean))].sort();
      const diets = [...new Set(recipes.flatMap((r) => r.diets || []))].sort();
      const cuisineSel = el("#cuisineFilter");
      cuisines.forEach((c) => cuisineSel.insertAdjacentHTML("beforeend", `<option value="${c}">${c}</option>`));
      const dietSel = el("#dietFilter");
      diets.forEach((d) => dietSel.insertAdjacentHTML("beforeend", `<option value="${d}">${d}</option>`));
    } catch (err) { /* silent — filters just stay minimal */ }
  }

  el("#searchInput").addEventListener("input", () => {
    clearTimeout(browseDebounce);
    browseDebounce = setTimeout(loadBrowse, 250);
  });
  el("#cuisineFilter").addEventListener("change", loadBrowse);
  el("#dietFilter").addEventListener("change", loadBrowse);

  // ============================================================
  // PANTRY VIEW
  // ============================================================
  async function loadIngredientCatalog() {
    try {
      const { ingredients } = await api("/ingredients");
      state.ingredients = ingredients;
    } catch (err) {
      toast("Couldn't load the ingredient list.", true);
    }
  }

  const pantrySearch = el("#pantrySearch");
  const suggestBox = el("#pantrySuggest");

  pantrySearch.addEventListener("input", () => {
    const q = pantrySearch.value.trim().toLowerCase();
    suggestBox.innerHTML = "";
    if (!q) { suggestBox.classList.remove("is-open"); return; }
    const have = new Set(state.pantry.map((p) => p.id));
    const matches = state.ingredients
      .filter((i) => i.name.toLowerCase().includes(q) && !have.has(i.id))
      .slice(0, 8);
    if (matches.length === 0) { suggestBox.classList.remove("is-open"); return; }
    matches.forEach((m) => {
      const row = document.createElement("div");
      row.className = "suggest-item";
      row.innerHTML = `<span>${m.name}</span><span class="tag">${m.category}</span>`;
      row.addEventListener("click", () => addToPantry(m));
      suggestBox.appendChild(row);
    });
    suggestBox.classList.add("is-open");
  });

  pantrySearch.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const first = suggestBox.querySelector(".suggest-item");
      if (first) first.click();
    }
    if (e.key === "Escape") suggestBox.classList.remove("is-open");
  });

  document.addEventListener("click", (e) => {
    if (!suggestBox.contains(e.target) && e.target !== pantrySearch) suggestBox.classList.remove("is-open");
  });

  function addToPantry(ingredient) {
    if (state.pantry.some((p) => p.id === ingredient.id)) return;
    state.pantry.push({ id: ingredient.id, name: ingredient.name });
    pantrySearch.value = "";
    suggestBox.classList.remove("is-open");
    renderChips();
    runPantryMatch();
  }

  function removeFromPantry(id) {
    state.pantry = state.pantry.filter((p) => p.id !== id);
    renderChips();
    runPantryMatch();
  }

  function renderChips() {
    const row = el("#pantryChips");
    row.innerHTML = "";
    state.pantry.forEach((p) => {
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.innerHTML = `${p.name} <button aria-label="Remove ${p.name}">✕</button>`;
      chip.querySelector("button").addEventListener("click", () => removeFromPantry(p.id));
      row.appendChild(chip);
    });
    el("#pantryCount").textContent = state.pantry.length;
  }

  el("#hopsRange").addEventListener("input", (e) => {
    state.hops = parseInt(e.target.value, 10);
    el("#hopsVal").textContent = state.hops;
    el("#hopsPlural").textContent = state.hops === 1 ? "" : "s";
    runPantryMatch();
  });
  el("#missingRange").addEventListener("input", (e) => {
    state.maxMissing = parseInt(e.target.value, 10);
    el("#missingVal").textContent = state.maxMissing;
    runPantryMatch();
  });

  let pantryDebounce;
  function runPantryMatch() {
    clearTimeout(pantryDebounce);
    const grid = el("#pantryResults");
    if (state.pantry.length === 0) {
      grid.innerHTML = "";
      grid.appendChild(stateBlock("The pantry is empty.", "Add a few ingredients above — even 3 or 4 — and PantryGraph will trace what you can cook, substitutions included."));
      return;
    }
    grid.innerHTML = "";
    grid.appendChild(stateBlock("Tracing substitution chains…", "Matching your pantry against the recipe graph."));
    pantryDebounce = setTimeout(async () => {
      try {
        const { results } = await api("/pantry/match", {
          method: "POST",
          body: JSON.stringify({
            have: state.pantry.map((p) => p.id),
            maxHops: state.hops,
            maxMissing: state.maxMissing,
          }),
        });
        grid.innerHTML = "";
        if (results.length === 0) {
          grid.appendChild(stateBlock("Nothing fits yet.", "Add more ingredients, raise the substitution depth, or allow more missing ingredients."));
          return;
        }
        results.forEach((r) => grid.appendChild(renderMatchCard(r)));
      } catch (err) {
        grid.innerHTML = "";
        grid.appendChild(stateBlock("Couldn't match your pantry.", err.message));
      }
    }, 200);
  }

  function renderMatchCard(result) {
    const { recipe, ingredients, missingCount, matchScore } = result;
    const pct = Math.round(matchScore * 100);
    const card = document.createElement("div");
    card.className = "recipe-card";
    card.tabIndex = 0;
    const missingLine = missingCount === 0
      ? `<span class="card-missing" style="color:var(--sage-dim)">Fully covered</span>`
      : `<span class="card-missing">${missingCount} required ingredient${missingCount === 1 ? "" : "s"} missing</span>`;

    card.innerHTML = `
      <div class="match-score ${pct === 100 ? "is-full" : ""}">${pct}%</div>
      <div class="card-eyebrow"><span>${recipe.difficulty || ""}</span></div>
      <h3 class="card-title">${recipe.name}</h3>
      <p class="card-desc">${recipe.description || ""}</p>
      ${missingLine}
      <div class="card-tags">${ingredients.filter((i) => i.via && i.covered).map((i) => `<span class="tag" title="via ${i.via.join(" → ")}">↳ ${i.name}</span>`).join("")}</div>
    `;
    card.addEventListener("click", () => openDetail(recipe.id, "pantry"));
    card.addEventListener("keydown", (e) => { if (e.key === "Enter") openDetail(recipe.id, "pantry"); });
    return card;
  }

  // ============================================================
  // DETAIL VIEW
  // ============================================================
  async function openDetail(id, fromView) {
    state.currentRecipeId = id;
    state.pantry.lastView = fromView;
    showView("detail");
    const container = el("#detailContent");
    container.innerHTML = "";
    container.appendChild(stateBlock("Pulling the card…", "Loading recipe and graph."));

    try {
      const [detail, graph] = await Promise.all([
        api(`/recipes/${id}`),
        api(`/graph/recipe/${id}`),
      ]);
      renderDetail(detail, graph);
      loadFlavorBridge(detail);
    } catch (err) {
      container.innerHTML = "";
      container.appendChild(stateBlock("Couldn't load this recipe.", err.message));
    }
  }

  function renderDetail(recipe, graph) {
    const container = el("#detailContent");
    container.innerHTML = `
      <div class="detail-card">
        <div class="detail-eyebrow">${recipe.cuisine || ""} · ${recipe.difficulty || ""}</div>
        <h2 class="detail-title">${recipe.name}</h2>
        <p class="detail-desc">${recipe.description || ""}</p>
        <div class="detail-meta-row">
          <span>⏱ prep ${recipe.prepTime}m</span>
          <span>🔥 cook ${recipe.cookTime}m</span>
          <span>🍽 serves ${recipe.servings}</span>
        </div>
        <div class="detail-tags">${(recipe.diets || []).map((d) => `<span class="tag">${d}</span>`).join("")}</div>
        <ul class="ingredient-list">
          ${recipe.ingredients.map((i) => `
            <li>
              <span>${i.name}${i.optional ? '<span class="ingredient-optional">optional</span>' : ""}
                ${i.substitutes && i.substitutes.length ? `<span class="ingredient-subs">stand-ins: ${i.substitutes.join(", ")}</span>` : ""}
              </span>
              <span class="ingredient-qty">${formatQty(i.quantity, i.unit)}</span>
            </li>`).join("")}
        </ul>
      </div>
      <div class="graph-panel">
        <div class="graph-panel-label">Ingredient corkboard</div>
        <svg id="graphSvg" width="100%" height="480"></svg>
        <div class="graph-legend">
          <span><i class="dot" style="background:var(--rust)"></i>Recipe</span>
          <span><i class="dot" style="background:var(--sage)"></i>Ingredient</span>
          <span><i class="dot" style="background:var(--butter)"></i>Substitute</span>
        </div>
      </div>
      <div class="bridge-section" style="grid-column: 1 / -1;">
        <h3>Flavor bridges</h3>
        <p class="hint">Recipes built on flavors that pair with this dish's ingredients — a way to wander the drawer, not just search it.</p>
        <div id="bridgeGrid" class="card-grid"></div>
      </div>
    `;
    renderGraph(graph);
  }

  function formatQty(qty, unit) {
    if (qty === null || qty === undefined) return "";
    return `${qty} ${unit || ""}`.trim();
  }

  async function loadFlavorBridge(recipe) {
    const grid = el("#bridgeGrid");
    if (!grid) return;
    grid.appendChild(stateBlock("Finding bridges…", "Scanning flavor pairings."));
    // Use the recipe's most "central" ingredient (first non-optional one) as the anchor.
    const anchor = recipe.ingredients.find((i) => !i.optional) || recipe.ingredients[0];
    if (!anchor) { grid.innerHTML = ""; return; }
    try {
      const { results } = await api(`/pantry/flavor-bridge/${anchor.id}`);
      grid.innerHTML = "";
      if (results.length === 0) {
        grid.appendChild(stateBlock("No bridges found.", `Nothing else in the drawer pairs with ${anchor.name} yet.`));
        return;
      }
      results.slice(0, 6).forEach((r) => {
        const card = document.createElement("div");
        card.className = "recipe-card";
        card.tabIndex = 0;
        card.innerHTML = `
          <div class="card-eyebrow"><span>${r.recipe.difficulty || ""}</span></div>
          <h3 class="card-title">${r.recipe.name}</h3>
          <p class="card-desc">${r.recipe.description || ""}</p>
          <div class="card-tags">${r.pairedVia.map((p) => `<span class="tag">via ${p}</span>`).join("")}</div>
        `;
        card.addEventListener("click", () => openDetail(r.recipe.id, "pantry"));
        grid.appendChild(card);
      });
    } catch (err) {
      grid.innerHTML = "";
      grid.appendChild(stateBlock("Couldn't load flavor bridges.", err.message));
    }
  }

  // ---------- D3 corkboard graph ----------
  function renderGraph(graph) {
    const svgEl = el("#graphSvg");
    const width = svgEl.clientWidth || 600;
    const height = 480;
    const svg = d3.select(svgEl).attr("viewBox", [0, 0, width, height]);

    const colorFor = (type) => (type === "recipe" ? "#B3502E" : type === "substitute" ? "#E3AE45" : "#7F9270");

    const nodes = graph.nodes.map((n) => ({ ...n }));
    const links = graph.edges.map((e) => ({ ...e }));

    const sim = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(links).id((d) => d.id).distance((l) => (l.type === "substitute" ? 70 : 110)).strength(0.7))
      .force("charge", d3.forceManyBody().strength(-220))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collision", d3.forceCollide().radius(38));

    const link = svg.append("g")
      .selectAll("line")
      .data(links)
      .join("line")
      .attr("stroke", (d) => (d.type === "substitute" ? "#E3AE45" : "rgba(241,236,222,0.35)"))
      .attr("stroke-width", (d) => (d.type === "substitute" ? 1.4 : 1.6))
      .attr("stroke-dasharray", (d) => (d.type === "substitute" ? "3,4" : "0"));

    const node = svg.append("g")
      .selectAll("g")
      .data(nodes)
      .join("g")
      .call(drag(sim));

    node.append("circle")
      .attr("r", (d) => (d.type === "recipe" ? 16 : 10))
      .attr("fill", (d) => colorFor(d.type))
      .attr("stroke", "#1F241F")
      .attr("stroke-width", 2)
      .attr("opacity", (d) => (d.optional ? 0.55 : 1));

    node.append("text")
      .text((d) => d.label)
      .attr("x", 0)
      .attr("y", (d) => (d.type === "recipe" ? -22 : -15))
      .attr("text-anchor", "middle")
      .attr("font-family", "IBM Plex Mono, monospace")
      .attr("font-size", (d) => (d.type === "recipe" ? 12 : 10.5))
      .attr("fill", "#F1ECDE");

    sim.on("tick", () => {
      link
        .attr("x1", (d) => d.source.x).attr("y1", (d) => d.source.y)
        .attr("x2", (d) => d.target.x).attr("y2", (d) => d.target.y);
      node.attr("transform", (d) => `translate(${d.x},${d.y})`);
    });

    function drag(simulation) {
      function started(event, d) {
        if (!event.active) simulation.alphaTarget(0.25).restart();
        d.fx = d.x; d.fy = d.y;
      }
      function dragged(event, d) { d.fx = event.x; d.fy = event.y; }
      function ended(event, d) {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null; d.fy = null;
      }
      return d3.drag().on("start", started).on("drag", dragged).on("end", ended);
    }
  }

  // ---------- boot ----------
  async function boot() {
    renderChips();
    await Promise.all([loadFilterOptions(), loadIngredientCatalog()]);
    await loadBrowse();
  }
  boot();
})();
