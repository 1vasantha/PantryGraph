require("dotenv").config();
const { runWrite, close, verifyConnection, lastError } = require("../src/db");
const { ingredients, cuisines, dietTags, substitutes, pairings, recipes } = require("./data");

async function main() {
  console.log("Connecting to CognoDB...");
  const ok = await verifyConnection();
  if (!ok) {
    console.error("Could not connect to CognoDB:", lastError()?.message);
    process.exit(1);
  }

  console.log("Creating constraints...");
  await runWrite(`CREATE CONSTRAINT recipe_id IF NOT EXISTS FOR (r:Recipe) REQUIRE r.id IS UNIQUE`);
  await runWrite(`CREATE CONSTRAINT ingredient_id IF NOT EXISTS FOR (i:Ingredient) REQUIRE i.id IS UNIQUE`);
  await runWrite(`CREATE CONSTRAINT cuisine_name IF NOT EXISTS FOR (c:Cuisine) REQUIRE c.name IS UNIQUE`);
  await runWrite(`CREATE CONSTRAINT diet_name IF NOT EXISTS FOR (d:DietTag) REQUIRE d.name IS UNIQUE`);

  console.log(`Loading ${ingredients.length} ingredients...`);
  await runWrite(
    `UNWIND $rows AS row
     MERGE (i:Ingredient {id: row.id})
     SET i.name = row.name, i.category = row.category`,
    { rows: ingredients }
  );

  console.log(`Loading ${cuisines.length} cuisines and ${dietTags.length} diet tags...`);
  await runWrite(`UNWIND $rows AS name MERGE (:Cuisine {name: name})`, { rows: cuisines });
  await runWrite(`UNWIND $rows AS name MERGE (:DietTag {name: name})`, { rows: dietTags });

  console.log(`Loading ${recipes.length} recipes and REQUIRES relationships...`);
  await runWrite(
    `UNWIND $rows AS row
     MERGE (r:Recipe {id: row.id})
     SET r.name = row.name, r.description = row.description, r.prepTime = row.prepTime,
         r.cookTime = row.cookTime, r.servings = row.servings, r.difficulty = row.difficulty
     WITH r, row
     MATCH (c:Cuisine {name: row.cuisine})
     MERGE (r)-[:BELONGS_TO]->(c)
     WITH r, row
     UNWIND row.diets AS dietName
     MATCH (d:DietTag {name: dietName})
     MERGE (r)-[:TAGGED]->(d)`,
    { rows: recipes }
  );

  await runWrite(
    `UNWIND $rows AS row
     MATCH (r:Recipe {id: row.id})
     UNWIND row.requires AS req
     MATCH (i:Ingredient {id: req.id})
     MERGE (r)-[rel:REQUIRES]->(i)
     SET rel.quantity = req.qty, rel.unit = req.unit, rel.optional = coalesce(req.optional, false)`,
    { rows: recipes }
  );

  console.log(`Loading ${substitutes.length} substitution edges...`);
  await runWrite(
    `UNWIND $rows AS row
     MATCH (a:Ingredient {id: row.from}), (b:Ingredient {id: row.to})
     MERGE (a)-[rel:SUBSTITUTE_FOR]->(b)
     SET rel.ratio = row.ratio, rel.notes = row.notes, rel.confidence = row.confidence`,
    { rows: substitutes }
  );

  console.log(`Loading ${pairings.length} flavor-pairing edges...`);
  await runWrite(
    `UNWIND $rows AS row
     MATCH (a:Ingredient {id: row[0]}), (b:Ingredient {id: row[1]})
     MERGE (a)-[:PAIRS_WITH]->(b)`,
    { rows: pairings }
  );

  console.log("Seed complete.");
  await close();
}

main().catch(async (err) => {
  console.error("Seed failed:", err);
  await close();
  process.exit(1);
});
