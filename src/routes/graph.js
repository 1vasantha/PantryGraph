const express = require("express");
const { runQuery } = require("../db");
const router = express.Router();

// GET /api/graph/recipe/:id — recipe + its ingredients + each ingredient's
// direct substitutes, shaped as nodes/edges for the corkboard visualization.
router.get("/recipe/:id", async (req, res, next) => {
  try {
    const records = await runQuery(
      `MATCH (r:Recipe {id: $id})
       OPTIONAL MATCH (r)-[req:REQUIRES]->(i:Ingredient)
       OPTIONAL MATCH (i)-[s:SUBSTITUTE_FOR]->(sub:Ingredient)
       RETURN r, collect(DISTINCT {ingredient: i, optional: req.optional}) AS ingredients,
              collect(DISTINCT {from: i.id, to: sub.id, name: sub.name}) AS subEdges`,
      { id: req.params.id }
    );

    if (records.length === 0 || !records[0].get("r")) {
      return res.status(404).json({ error: "Recipe not found" });
    }

    const rec = records[0];
    const recipeProps = rec.get("r").properties;
    const ingredientRows = rec.get("ingredients").filter((row) => row.ingredient);
    const subEdgeRows = rec.get("subEdges").filter((row) => row.to);

    const nodes = [
      { id: `recipe:${recipeProps.id}`, type: "recipe", label: recipeProps.name },
      ...ingredientRows.map((row) => ({
        id: `ingredient:${row.ingredient.properties.id}`,
        type: "ingredient",
        label: row.ingredient.properties.name,
        optional: !!row.optional,
      })),
    ];

    const substituteNodeIds = new Set();
    subEdgeRows.forEach((row) => substituteNodeIds.add(row.to));
    ingredientRows.forEach((row) => substituteNodeIds.delete(row.ingredient.properties.id));
    substituteNodeIds.forEach((id) => {
      const match = subEdgeRows.find((row) => row.to === id);
      nodes.push({ id: `ingredient:${id}`, type: "substitute", label: match.name });
    });

    const edges = [
      ...ingredientRows.map((row) => ({
        source: `recipe:${recipeProps.id}`,
        target: `ingredient:${row.ingredient.properties.id}`,
        type: "requires",
      })),
      ...subEdgeRows.map((row) => ({
        source: `ingredient:${row.from}`,
        target: `ingredient:${row.to}`,
        type: "substitute",
      })),
    ];

    res.json({ nodes, edges });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
