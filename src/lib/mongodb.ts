import "server-only";

import { MongoClient, type Db } from "mongodb";

type MongoConnection = { client: MongoClient; db: Db };
type MongoConfig = { mongoURI: string; databaseName: string };
const processState = globalThis as typeof globalThis & {
  easyMarriageMongoConnection?: Promise<MongoConnection>;
};

export function getMongoConnection(config: MongoConfig) {
  processState.easyMarriageMongoConnection ??= connect(config).catch((error: unknown) => {
    delete processState.easyMarriageMongoConnection;
    throw error;
  });
  return processState.easyMarriageMongoConnection;
}

async function connect({ mongoURI, databaseName }: MongoConfig) {
  const client = new MongoClient(mongoURI, { maxPoolSize: 10, serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    return { client, db: client.db(databaseName) };
  } catch (error) {
    await client.close();
    throw error;
  }
}
