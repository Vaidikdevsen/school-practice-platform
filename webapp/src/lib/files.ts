import "server-only";
import { promises as fs } from "node:fs";

export const titleize = (slug: string) => {
  const spaced = slug.replace(/[-_]+/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

export async function dirs(path: string) {
  try {
    return (await fs.readdir(path, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return [];
  }
}

export async function files(path: string) {
  try {
    return (await fs.readdir(path, { withFileTypes: true })).filter((d) => d.isFile()).map((d) => d.name);
  } catch {
    return [];
  }
}