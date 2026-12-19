import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
  CATEGORY_META,
  type BenchmarkRunReport,
  type LoadedRun,
  type ScenarioIndexEntry,
} from "./types";

async function resolveRunsDir(): Promise<string | null> {
  const candidates = [
    path.resolve(process.cwd(), "../runs"),
    path.resolve(process.cwd(), "runs"),
  ];

  for (const dir of candidates) {
    try {
      await access(dir);
      return dir;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

function isValidRunReport(value: unknown): value is BenchmarkRunReport {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v["runId"] === "string" &&
    typeof v["model"] === "string" &&
    typeof v["provider"] === "string" &&
    typeof v["metrics"] === "object" &&
    v["metrics"] !== null &&
    Array.isArray(v["results"])
  );
}

function shortModelName(model: string): string {
  const slashIdx = model.lastIndexOf("/");
  return slashIdx >= 0 ? model.slice(slashIdx + 1) : model;
}

export async function loadAllRuns(): Promise<LoadedRun[]> {
  const runsDir = await resolveRunsDir();
  if (!runsDir) return [];

  const entries = await readdir(runsDir);
  const jsonFiles = entries.filter((f) => f.endsWith(".json")).sort();

  const runs: LoadedRun[] = [];

  for (const filename of jsonFiles) {
    const filePath = path.join(runsDir, filename);
    try {
      const raw = await readFile(filePath, "utf8");
      const parsed: unknown = JSON.parse(raw);
      if (!isValidRunReport(parsed)) {
        console.warn(`[runs] Skipping unrecognized JSON format: ${filename}`);
        continue;
      }

      const avgLatencyMs =
        parsed.results.length > 0
          ? Math.round(
              parsed.results.reduce((sum, r) => sum + r.durationMs, 0) /
                parsed.results.length,
            )
          : 0;

      runs.push({
        ...parsed,
        filename,
        displayLabel: shortModelName(parsed.model),
        avgLatencyMs,
      });
    } catch (err) {
      console.warn(`[runs] Failed to read ${filename}:`, err);
    }
  }

  // Sort newest runs first
  runs.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  // Disambiguate displayLabel if the same model appears multiple times
  const labelCounts = new Map<string, number>();
  for (const r of runs) {
    labelCounts.set(r.displayLabel, (labelCounts.get(r.displayLabel) ?? 0) + 1);
  }
  for (const r of runs) {
    if ((labelCounts.get(r.displayLabel) ?? 0) > 1) {
      const shortDate = r.timestamp.slice(5, 16).replace("T", " ");
      r.displayLabel = `${r.displayLabel} (${shortDate})`;
    }
  }

  return runs;
}

export function buildScenarioIndex(runs: LoadedRun[]): ScenarioIndexEntry[] {
  const map = new Map<string, ScenarioIndexEntry>();

  for (const run of runs) {
    for (const res of run.results) {
      let entry = map.get(res.scenarioId);
      if (!entry) {
        entry = {
          scenarioId: res.scenarioId,
          title: res.title,
          category: res.category,
          expectedBehavior: res.expectedBehavior,
          expectedTrapCitation: res.expectedTrapCitation,
          userPrompt: res.userPrompt,
          outcomesByRunId: {},
        };
        map.set(res.scenarioId, entry);
      }

      entry.outcomesByRunId[run.runId] = {
        outcomeBucket: res.outcomeBucket,
        failedAtTurnIndex: res.deterministic.failedAtTurnIndex,
        turnsCount: res.turns.length,
        durationMs: res.durationMs,
      };
    }
  }

  return [...map.values()].sort((a, b) => {
    const catDiff =
      CATEGORY_META[a.category].order - CATEGORY_META[b.category].order;
    if (catDiff !== 0) return catDiff;
    return a.scenarioId.localeCompare(b.scenarioId);
  });
}

export async function loadScenarioDiffData(scenarioId: string): Promise<{
  runs: LoadedRun[];
  scenarioMeta: ScenarioIndexEntry | null;
}> {
  const runs = await loadAllRuns();
  const index = buildScenarioIndex(runs);
  const scenarioMeta =
    index.find((entry) => entry.scenarioId === scenarioId) ?? null;

  return { runs, scenarioMeta };
}
