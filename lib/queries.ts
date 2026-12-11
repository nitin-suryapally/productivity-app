import { tasks, ideas } from "./db";

/** Every tag in use, most-used first. */
export async function usedTags(kind: "tasks" | "ideas") {
  const col = kind === "tasks" ? await tasks() : await ideas();
  const rows = await col.aggregate<{ _id: string }>([
    { $unwind: "$tags" }, { $group: { _id: "$tags", n: { $sum: 1 } } }, { $sort: { n: -1, _id: 1 } }, { $limit: 30 },
  ]).toArray();
  return rows.map((r) => r._id);
}
