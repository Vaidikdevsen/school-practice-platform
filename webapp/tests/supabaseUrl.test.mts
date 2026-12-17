import test from "node:test";
import assert from "node:assert/strict";
import { resolveSupabaseUrl } from "../src/lib/supabaseUrl.ts";

test("resolves a same-origin Supabase path in the browser", () => {
  assert.equal(
    resolveSupabaseUrl("/supabase", "https://boardprep.example"),
    "https://boardprep.example/supabase"
  );
});

test("uses the internal Supabase URL during server rendering", () => {
  assert.equal(
    resolveSupabaseUrl("/supabase", undefined, "http://host.docker.internal:54321"),
    "http://host.docker.internal:54321"
  );
});

test("leaves absolute Supabase URLs unchanged", () => {
  assert.equal(
    resolveSupabaseUrl("https://project.supabase.co"),
    "https://project.supabase.co"
  );
});
