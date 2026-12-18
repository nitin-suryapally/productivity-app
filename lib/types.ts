import type { ObjectId } from "mongodb";

export type Priority = "high" | "med" | "low";
export type Repeat = { unit: "day" | "week" | "month"; days?: number[] }; // days: 0=Sun..6=Sat, weekly only

export type Task = {
  _id?: ObjectId;
  title: string;
  due: Date | null;
  hasTime: boolean;
  repeat: Repeat | null;
  priority: Priority | null;
  tags: string[];
  done: boolean;
  completions: Date[];
  createdAt: Date;
};

export type Goal = { _id?: ObjectId; title: string; progress: number; notes: string; updatedAt: Date };

// One entry per local day; _id is the day ("2026-12-18"), so there can never be two.
export type DiaryEntry = { _id: string; text: string; updatedAt: Date };

export const IDEA_STATUSES = ["new", "exploring", "doing", "done", "dropped"] as const;
export type IdeaStatus = (typeof IDEA_STATUSES)[number];
export type Idea = { _id?: ObjectId; text: string; tags: string[]; status: IdeaStatus; createdAt: Date; updatedAt: Date };
