const express = require("express");
const { runQuery } = require("../db");
const router = express.Router();

// GET /api/recipes?cuisine=Thai&diet=vegan&q=curry
router.get("/", async (req, res, next) => {
  try {
    const { cuisine = null, diet = null, q = null } = req.query;
    const records = await runQuery(
      `MATCH (r:Recipe)-[:BELONGS_TO]->(c:Cuisine)
       OPTIONAL MATCH (r)-[:TAGGED]->(d:DietTag)
       WITH r, c, collect(DISTINCT d.name) AS diets
       WHERE ($cuisine IS NULL OR c.name = $cuisine)
         AND ($diet IS NULL OR $diet IN diets)
         AND ($q IS NULL OR toLower(r.name) CONTAINS toLower($q) OR toLower(r.description) CONTAINS toLower($q))
       WITH r, c, diets
       MATCH (r)-[:REQUIRES]->(i:Ingredient)
       RETURN r, c.name AS cuisine, diets, count(i) AS ingredientCount
       ORDER BY r.name`,
      { cuisine, diet, q }
    );

    const recipes = records.map((rec) => ({
      ...rec.get("r").properties,
      cuisine: rec.get("cuisine"),
      diets: rec.get("diets"),
      ingredientCount: rec.get("ingredientCount"),
    }));

    res.json({ recipes });
  } catch (err) {
    next(err);
  }
});

// GET /api/recipes/:id — full detail incl. one-hop substitute options per ingredient
router.get("/:id", async (req, res, next) => {
  try {
    const records = await runQuery(
      `MATCH (r:Recipe {id: $id})
       OPTIONAL MATCH (r)-[:BELONGS_TO]->(c:Cuisine)
       OPTIONAL MATCH (r)-[:TAGGED]->(d:DietTag)
       OPTIONAL MATCH (r)-[req:REQUIRES]->(i:Ingredient)
       OPTIONAL MATCH (i)-[:SUBSTITUTE_FOR]->(sub:Ingredient)
       WITH r, c, collect(DISTINCT d.name) AS diets, i, req,
            [x IN collect(DISTINCT sub.name) WHERE x IS NOT NULL] AS subs
       RETURN r, c.name AS cuisine, diets,
              collect({
                id: i.id, name: i.name, category: i.category,
                quantity: req.quantity, unit: req.unit, optional: req.optional,
                substitutes: subs
              }) AS ingredients`,
      { id: req.params.id }
    );

    if (records.length === 0 || !records[0].get("r")) {
      return res.status(404).json({ error: "Recipe not found" });
    }

    const rec = records[0];
    res.json({
      ...rec.get("r").properties,
      cuisine: rec.get("cuisine"),
      diets: rec.get("diets"),
      ingredients: rec.get("ingredients").filter((i) => i.id),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
