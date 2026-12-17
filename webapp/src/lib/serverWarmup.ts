import { serverCache } from "./serverCache";
import { listMocks, listSubjects } from "../services/mockService";
import { listPapers } from "../services/pyqService";
import { RevisionService } from "../services/revisionService";
import { listAllAnnouncements } from "../services/announcementService";
import { listActiveQotd, listAllQotd } from "../services/qotdService";
import { listDoubts } from "../services/doubtService";
import { listCurriculum } from "../functions/adminCurriculum";

/**
 * Proactive Server-Side Cache Pre-Warmer & Background Database Sync Daemon.
 *
 * Instead of waiting for a user request to hit the database on a cold cache,
 * the server itself periodically syncs the core datasets from Supabase into
 * server RAM + disk snapshot every 2.5 minutes (150_000 ms).
 */

const SYNC_INTERVAL_MS = 150 * 1000; // 2.5 minutes
let daemonStarted = false;
let lastSyncAt: string | null = null;
let syncCount = 0;

export async function runServerCacheSync(forceRefresh = false): Promise<{
  ok: boolean;
  lastSyncAt: string;
  syncCount: number;
}> {
  const tasks: Array<Promise<unknown>> = [
    listSubjects(),
    listMocks(),
    listPapers(),
    RevisionService.listRevisionSheets(),
    listAllAnnouncements(),
    listActiveQotd({ classLevel: 10 }),
    listActiveQotd({ classLevel: 12 }),
    listAllQotd(),
    listDoubts(),
    listCurriculum(),
  ];

  if (forceRefresh) {
    serverCache.invalidateByTags(
      "mocks",
      "pyqs",
      "revision",
      "announcements",
      "qotd",
      "doubts",
      "curriculum"
    );
  }

  await Promise.allSettled(tasks);
  lastSyncAt = new Date().toISOString();
  syncCount += 1;
  return { ok: true, lastSyncAt, syncCount };
}

export function startServerSyncDaemon() {
  if (daemonStarted) return;
  daemonStarted = true;

  // Initial non-blocking pre-warm on server boot
  setTimeout(() => {
    void runServerCacheSync(false).catch(() => {});
  }, 500);

  // Periodic background sync every 2.5 minutes so server RAM stays warm
  const timer = setInterval(() => {
    void runServerCacheSync(true).catch(() => {});
  }, SYNC_INTERVAL_MS);

  if (typeof timer === "object" && "unref" in timer) {
    timer.unref();
  }
}

export function getServerSyncStatus() {
  return {
    daemonStarted,
    lastSyncAt,
    syncCount,
    syncIntervalSeconds: SYNC_INTERVAL_MS / 1000,
    cacheStats: serverCache.stats(),
  };
}
