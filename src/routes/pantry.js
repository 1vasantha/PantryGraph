const express = require("express");
const { runQuery } = require("../db");
const router = express.Router();

/**
 * POST /api/pantry/match
 * body: { have: string[] ingredient ids, maxHops?: 0-3, maxMissing?: 0-5 }
 *
 * For every recipe, checks whether each REQUIRED ingredient is either directly
 * in the pantry or reachable via a chain of up to `maxHops` SUBSTITUTE_FOR
 * relationships (e.g. coconut-oil -> margarine -> butter). Ranks recipes by
 * how much of the pantry covers them and how many required ingredients are
 * still missing. This variable-length, per-recipe aggregation is the kind of
 * query that needs a recursive CTE per ingredient in a relational schema —
 * here it's a single traversal.
 */
router.post("/match", async (req, res, next) => {
  try {
    const have = Array.isArray(req.body.have) ? req.body.have.slice(0, 200) : [];
    const maxHops = Math.min(Math.max(parseInt(req.body.maxHops, 10) || 1, 0), 3);
    const maxMissing = Math.min(Math.max(parseInt(req.body.maxMissing, 10) || 2, 0), 10);

    if (have.length === 0) {
      return res.json({ results: [] });
    }

    const records = await runQuery(
      `MATCH (r:Recipe)-[req:REQUIRES]->(need:Ingredient)
       OPTIONAL MATCH sub = (have:Ingredient)-[:SUBSTITUTE_FOR*0..${maxHops}]->(need)
       WHERE have.id IN $haveIds
       WITH r, need, req,
            CASE WHEN sub IS NOT NULL THEN true ELSE false END AS covered,
            CASE WHEN sub IS NOT NULL AND length(sub) > 0
                 THEN [n IN nodes(sub) | n.name] ELSE null END AS viaChain
       WITH r, collect({
              id: need.id, name: need.name, required: NOT coalesce(req.optional, false),
              covered: covered, via: viaChain
            }) AS status
       WITH r, status,
            size([x IN status WHERE x.covered]) AS haveCount,
            size([x IN status WHERE NOT x.covered AND x.required]) AS missingCount,
            size(status) AS total
       WHERE missingCount <= $maxMissing
       RETURN r, status, haveCount, missingCount, total,
              toFloat(haveCount) / total AS matchScore
       ORDER BY matchScore DESC, missingCount ASC, r.name ASC
       LIMIT 25`,
      { haveIds: have, maxMissing }
    );

    res.json({
      results: records.map((r) => ({
        recipe: r.get("r").properties,
        ingredients: r.get("status"),
        haveCount: r.get("haveCount"),
        missingCount: r.get("missingCount"),
        total: r.get("total"),
        matchScore: r.get("matchScore"),
      })),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/pantry/flavor-bridge/:ingredientId
 * "You have X — here's what else it pairs well with, and recipes that use
 * those pairings but don't call for X directly." A NOT-EXISTS-style pattern
 * that's awkward to express as a relational anti-join across two join tables.
 */
router.get("/flavor-bridge/:id", async (req, res, next) => {
  try {
    const records = await runQuery(
      `MATCH (i:Ingredient {id: $id})-[:PAIRS_WITH]-(p:Ingredient)<-[:REQUIRES]-(r:Recipe)
       WHERE NOT (r)-[:REQUIRES]->(i)
       WITH r, collect(DISTINCT p.name) AS pairedVia
       RETURN r, pairedVia
       ORDER BY size(pairedVia) DESC, r.name
       LIMIT 12`,
      { id: req.params.id }
    );
    res.json({
      results: records.map((r) => ({
        recipe: r.get("r").properties,
        pairedVia: r.get("pairedVia"),
      })),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
