const neo4j = require("neo4j-driver");

const URI = process.env.COGNODB_URI;
const USER = process.env.COGNODB_USER || "cognodb";
const PASSWORD = process.env.COGNODB_PASSWORD;
const DATABASE = process.env.COGNODB_DATABASE || "neo4j";

let driver = null;
let connectionError = null;

/**
 * Lazily creates a single shared driver instance. CognoDB speaks openCypher
 * over Bolt, so the official Neo4j driver works unmodified.
 */
function getDriver() {
  if (driver) return driver;
  if (!URI || !PASSWORD) {
    connectionError = new Error(
      "Missing COGNODB_URI / COGNODB_PASSWORD environment variables."
    );
    throw connectionError;
  }
  driver = neo4j.driver(URI, neo4j.auth.basic(USER, PASSWORD), {
    maxConnectionPoolSize: 20, // free-tier instance caps at 200 connections total
    connectionAcquisitionTimeout: 10_000,
    disableLosslessIntegers: true, // return plain JS numbers instead of Integer objects
  });
  return driver;
}

/** Verifies connectivity once at boot so startup fails loudly, not on first request. */
async function verifyConnection() {
  try {
    const d = getDriver();
    await d.verifyConnectivity({ database: DATABASE });
    connectionError = null;
    return true;
  } catch (err) {
    connectionError = err;
    return false;
  }
}

function isConnected() {
  return !connectionError;
}

function lastError() {
  return connectionError;
}

/**
 * Runs a single parameterised Cypher statement in a managed session and
 * returns plain records. Every query in this app goes through here so
 * params are always bound, never string-concatenated.
 */
async function runQuery(cypher, params = {}) {
  const d = getDriver();
  const session = d.session({ database: DATABASE, defaultAccessMode: neo4j.session.READ });
  try {
    const result = await session.run(cypher, params);
    return result.records;
  } finally {
    await session.close();
  }
}

/** Same as runQuery but opens a WRITE session (used only by the seed script). */
async function runWrite(cypher, params = {}) {
  const d = getDriver();
  const session = d.session({ database: DATABASE, defaultAccessMode: neo4j.session.WRITE });
  try {
    const result = await session.run(cypher, params);
    return result.records;
  } finally {
    await session.close();
  }
}

async function close() {
  if (driver) await driver.close();
}

module.exports = { getDriver, verifyConnection, isConnected, lastError, runQuery, runWrite, close };
