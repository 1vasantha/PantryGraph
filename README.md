# PantryGraph

**Cook from what you actually have — including what you could swap in.**

PantryGraph is a small full-stack app on top of a graph database (CognoDB Cloud, openCypher over Bolt). You build a
"pantry" of ingredients you own, and it finds every recipe you can make — tracing chains of ingredient
substitutions (e.g. *coconut oil → margarine → butter*) instead of just exact-name matches. It also surfaces
"flavor bridge" recipes: dishes built on flavors that pair with what you have, even if they don't call for that
ingredient at all.

```
Pantry:  garlic, tomato, olive oil, chili
              │
              ▼
  ┌─────────────────────────────┐        traced up to N hops through
  │   Spaghetti Aglio e Olio     │  ◀───  SUBSTITUTE_FOR chains, not just
  │   96% match · 0 missing      │        exact ingredient-name lookups
  └─────────────────────────────┘
```

---

## Why a graph database?

The core feature — *"what can I cook, allowing substitutions?"* — is a **variable-length reachability problem**,
not a lookup. An ingredient a person has may stand in for a recipe's required ingredient through a *chain* of
substitutions of unknown length (`coconut-oil → margarine → butter`, 2 hops), and every recipe needs this check
run independently for each of its ingredients, then aggregated into a match score and ranked.

In Postgres/MySQL this needs:
- A recursive CTE per ingredient to walk the substitution chain to an unknown depth, with a cycle guard.
- A correlated subquery or window function per recipe to count "reachable" vs. "missing" ingredients.
- A second recursive query, mirrored, for the "flavor bridge" anti-join ("ingredients that pair with X, used in
  recipes that *don't* use X").

In Cypher it's one traversal:

```cypher
OPTIONAL MATCH sub = (have:Ingredient)-[:SUBSTITUTE_FOR*0..2]->(need)
WHERE have.id IN $haveIds
```

The relationship-first model also means the schema grows without redesign: adding "pairs well with" edges,
dietary tags, or a `cuisine → region` hierarchy is a new edge type, not a new join table and a migration. And
because the *interesting* queries here are about connection distance ("how many hops of substitution"), not
row aggregation, a graph is the native representation — a relational schema would be flattening a graph back out
in every query.

---

## Data model

```
                 (:Cuisine)
                     ▲
                     │ BELONGS_TO
                     │
(:DietTag) ◀──TAGGED──(:Recipe)──REQUIRES{qty,unit,optional}──▶(:Ingredient)
                                                                    │  │
                                                       SUBSTITUTE_FOR{ratio,notes,confidence}
                                                                    │  (directed, chainable)
                                                                    ▼
                                                              (:Ingredient)
                                                                    │
                                                              PAIRS_WITH
                                                              (flavor affinity)
                                                                    ▼
                                                              (:Ingredient)
```

| Node | Key properties |
|---|---|
| `Recipe` | `id, name, description, prepTime, cookTime, servings, difficulty` |
| `Ingredient` | `id, name, category` |
| `Cuisine` | `name` |
| `DietTag` | `name` (vegan, gluten-free, …) |

| Relationship | Direction | Properties |
|---|---|---|
| `(Recipe)-[:REQUIRES]->(Ingredient)` | Recipe → Ingredient | `quantity, unit, optional` |
| `(Recipe)-[:BELONGS_TO]->(Cuisine)` | Recipe → Cuisine | — |
| `(Recipe)-[:TAGGED]->(DietTag)` | Recipe → DietTag | — |
| `(Ingredient)-[:SUBSTITUTE_FOR]->(Ingredient)` | substitute → original, **chainable** | `ratio, notes, confidence` |
| `(Ingredient)-[:PAIRS_WITH]->(Ingredient)` | flavor affinity, queried both ways | — |

Seed data: 63 ingredients, 18 recipes across 7 cuisines, 24 substitution edges (several 2–3 hops deep), 32 flavor
pairings — see [`seed/data.js`](./seed/data.js).

---

## Signature queries

All queries are parameterised through the official `neo4j-driver` — no string-concatenated Cypher anywhere in the
codebase (see [`src/db.js`](./src/db.js)'s single `runQuery`/`runWrite` chokepoint).

**1. Pantry match — the multi-hop traversal** ([`src/routes/pantry.js`](./src/routes/pantry.js))
For every recipe, checks each required ingredient against the pantry directly *or* via a `SUBSTITUTE_FOR` chain up
to `maxHops` long, then ranks recipes by coverage:
```cypher
MATCH (r:Recipe)-[req:REQUIRES]->(need:Ingredient)
OPTIONAL MATCH sub = (have:Ingredient)-[:SUBSTITUTE_FOR*0..$maxHops]->(need)
WHERE have.id IN $haveIds
WITH r, need, req, CASE WHEN sub IS NOT NULL THEN true ELSE false END AS covered
WITH r, collect({...}) AS status,
     size([x IN status WHERE x.covered]) AS haveCount,
     size([x IN status WHERE NOT x.covered AND x.required]) AS missingCount
WHERE missingCount <= $maxMissing
RETURN r, ..., toFloat(haveCount)/size(status) AS matchScore
ORDER BY matchScore DESC
```

**2. Flavor bridge — the relational-anti-join query** ([`src/routes/pantry.js`](./src/routes/pantry.js))
Recipes that use ingredients pairing with one you have, but that *don't* call for that ingredient directly:
```cypher
MATCH (i:Ingredient {id: $id})-[:PAIRS_WITH]-(p:Ingredient)<-[:REQUIRES]-(r:Recipe)
WHERE NOT (r)-[:REQUIRES]->(i)
RETURN r, collect(DISTINCT p.name) AS pairedVia
```

**3. Substitute chain explorer** ([`src/routes/ingredients.js`](./src/routes/ingredients.js)) — returns every
ingredient reachable from a given one within N hops, with the full chain and each step's swap ratio.

**4. Recipe graph for the corkboard view** ([`src/routes/graph.js`](./src/routes/graph.js)) — shapes a recipe, its
required ingredients, and their direct substitutes into a nodes/edges payload for the D3 force-graph on the detail
page.

---

## Tech stack

- **Database:** CognoDB Cloud (openCypher / Bolt 5.x), accessed via the official `neo4j-driver` for Node — no
  custom SDK.
- **Backend:** Node.js + Express. `helmet`, `cors`, rate limiting, and a single DB-connectivity gate so `/api/*`
  fails fast with a clear 503 instead of hanging when CognoDB is unreachable.
- **Frontend:** Vanilla HTML/CSS/JS (zero build step — deploys as static files served by the same Express app) +
  D3.js (CDN) for the force-directed ingredient graph.

---

## Setup

### 1. Provision CognoDB Cloud

1. Go to **https://console.cognodb.com/signup** and create a free account (no credit card required).
2. From the console, create a free **c0** instance and pick a region — provisioning takes under a minute.
3. Copy the connection URI (`bolt+s://<instance-id>.databases.cognodb.cloud`) and the generated password for the
   `cognodb` user. **The password is shown once** — save it immediately.

### 2. Configure the app

```bash
git clone <this-repo-url>
cd pantry-graph
npm install
cp .env.example .env
```

Edit `.env`:

```env
COGNODB_URI=bolt+s://<instance-id>.databases.cognodb.cloud
COGNODB_USER=cognodb
COGNODB_PASSWORD=<the password you saved>
COGNODB_DATABASE=neo4j
PORT=3000
CORS_ORIGIN=*
```

### 3. Seed the graph

```bash
npm run seed
```

This creates uniqueness constraints, then idempotently loads all nodes and relationships (safe to re-run — every
write uses `MERGE`).

### 4. Run

```bash
npm start          # production
npm run dev         # auto-restart on file changes
```

Open **http://localhost:3000**. If CognoDB is unreachable, the UI shows a clear error state rather than hanging —
check `GET /api/health` to confirm connectivity.

---

## Project structure

```
pantry-graph/
├── server.js                # Express entrypoint: security middleware, static hosting, error handling
├── src/
│   ├── db.js                 # Single driver instance; every query goes through runQuery/runWrite
│   └── routes/
│       ├── recipes.js         # List + detail
│       ├── ingredients.js     # Catalog, substitute-chain traversal, pairings
│       ├── pantry.js          # Pantry match (signature query) + flavor bridge
│       └── graph.js           # Nodes/edges payload for the D3 visualization
├── seed/
│   ├── data.js                # Hand-curated seed dataset
│   └── seed.js                # Idempotent loader (constraints + MERGE)
└── public/                   # Static frontend (no build step)
    ├── index.html
    ├── styles.css
    └── app.js
```

---

## Deploying a hosted demo (Render)

`render.yaml` is included, so the fastest path is **New → Blueprint** on Render, point it at this repo, and it
reads the config automatically. If you create the service manually instead, the `MODULE_NOT_FOUND: dotenv` error
means the build step never ran — set these exactly:

| Setting | Value |
|---|---|
| **Root Directory** | leave blank *only if* `package.json` sits at the repo root (i.e. you pushed the contents of `pantry-graph/`, not a parent folder). Otherwise set it to `pantry-graph`. |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Environment** | Node |

Then under **Environment → Environment Variables**, add `COGNODB_URI`, `COGNODB_USER`, `COGNODB_PASSWORD`,
`COGNODB_DATABASE` from your `.env` — never commit `.env` itself (it's gitignored). `package-lock.json` is
committed so Render's install is reproducible; don't delete it.

After the first deploy, run the seed script once, pointed at the same database — either locally:

```bash
COGNODB_URI=... COGNODB_PASSWORD=... npm run seed
```

or as a Render **Shell** / one-off job on the deployed service.

### Other hosts (Railway, Fly.io, Cyclic)

Same three settings apply generically: build command `npm install`, start command `npm start`, and the four
`COGNODB_*` env vars set in the host's dashboard.


*(Fill in your live demo link and screen recording here before submitting.)*

- **Demo:** `<your hosted URL>`
- **Screen recording:** `<link>`

## Screenshots

*(Add screenshots of the Browse drawer, My Pantry match view, and the recipe detail / corkboard graph here.)*

---

## Error handling

- `src/db.js` verifies connectivity once at boot and exposes `isConnected()`; `server.js` gates every `/api/*`
  route behind it, returning a clear 503 JSON payload instead of a hang or opaque 500.
- All route handlers funnel unexpected errors to a single Express error middleware that logs server-side and
  never leaks stack traces to the client.
- The frontend's `api()` helper distinguishes "network unreachable," "database unavailable" (503), and generic
  failures, and renders a dedicated empty/error state block for each — no silent failures or blank screens.
