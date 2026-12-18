import { MongoClient, type Db } from "mongodb";
import { connection } from "next/server";
import type { Task, Goal, Idea, DiaryEntry } from "./types";

// One client per server instance: serverless functions reuse it across requests.
const g = globalThis as unknown as { _mongo?: Promise<MongoClient> };

export async function db(): Promise<Db> {
  await connection(); // DB data is per-request: never read it at build time
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set (see .env.example)");
  g._mongo ??= new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 }).connect().catch((e) => {
    g._mongo = undefined; // don't cache a failed connect: retry on the next request
    console.error("MongoDB connect failed:", e.message);
    throw e;
  });
  return (await g._mongo).db();
}

export const tasks = async () => (await db()).collection<Task>("tasks");
export const goals = async () => (await db()).collection<Goal>("goals");
export const ideas = async () => (await db()).collection<Idea>("ideas");
export const diary = async () => (await db()).collection<DiaryEntry>("diary");
