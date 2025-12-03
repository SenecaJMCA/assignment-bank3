const { MongoClient } = require("mongodb");
require("dotenv").config();

const uri = process.env.MONGODB_URI;

const client = new MongoClient(uri);

const dbName = "MongoDBAtlasBank";
let db;
let clientsCollection;
let accountsCollection;

async function connectToMongo() {
  if (db) {
    return db;
  }
  try {
    await client.connect();
    console.log("Connected to MongoDB Atlas");

    db = client.db(dbName);

    clientsCollection = db.collection("Clients");
    accountsCollection = db.collection("Accounts");

    return db;
  } catch (err) {
    console.log("Conection can't be completed", err);
    throw err;
  }
}

module.exports = {
  connectToMongo,
  getDB: () => db,
  getClients: () => clientsCollection,
  getAccounts: () => accountsCollection,
};
