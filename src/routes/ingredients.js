const express = require("express");
const { runQuery } = require("../db");
const router = express.Router();

// GET /api/ingredients?q=gar
router.get("/", async (req, res, next) => {
  try {
    const { q = null } = req.query;
    const records = await runQuery(
      `MATCH (i:Ingredient)
       WHERE $q IS NULL OR toLower(i.name) CONTAINS toLower($q)
       RETURN i ORDER BY i.name`,
      { q }
    );
    res.json({ ingredients: records.map((r) => r.get("i").properties) });
  } catch (err) {
    next(err);
  }
});

// GET /api/ingredients/:id/substitutes?hops=2
// Multi-hop traversal: coconut-oil -> margarine -> butter is 2 hops.
router.get("/:id/substitutes", async (req, res, next) => {
  try {
    const hops = Math.min(parseInt(req.query.hops, 10) || 2, 4);
    // Neo4j does not allow parameters inside a variable-length relationship
    // range (*1..N must be a literal), so `hops` is interpolated here — but
    // only after being coerced to an integer and clamped to [.., 4] above,
    // so this can never carry injected Cypher. All *values* in this query
    // remain fully parameterised via $id.
    const records = await runQuery(
      `MATCH path = (i:Ingredient {id: $id})-[:SUBSTITUTE_FOR*1..${hops}]->(sub:Ingredient)
       RETURN sub, length(path) AS distance,
              [n IN nodes(path) | n.name] AS chain,
              [rel IN relationships(path) | {ratio: rel.ratio, notes: rel.notes, confidence: rel.confidence}] AS steps
       ORDER BY distance ASC`,
      { id: req.params.id }
    );
    res.json({
      results: records.map((r) => ({
        ingredient: r.get("sub").properties,
        distance: r.get("distance"),
        chain: r.get("chain"),
        steps: r.get("steps"),
      })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/ingredients/:id/pairings — flavor affinities + a recipe using each
router.get("/:id/pairings", async (req, res, next) => {
  try {
    const records = await runQuery(
      `MATCH (i:Ingredient {id: $id})-[:PAIRS_WITH]-(p:Ingredient)
       OPTIONAL MATCH (p)<-[:REQUIRES]-(r:Recipe)
       RETURN p, collect(DISTINCT r.name)[0..3] AS sampleRecipes`,
      { id: req.params.id }
    );
    res.json({
      pairings: records.map((r) => ({
        ingredient: r.get("p").properties,
        sampleRecipes: r.get("sampleRecipes"),
      })),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
