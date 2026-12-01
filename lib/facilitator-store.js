import { randomBytes } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { facilitatorBody, facilitatorRecord, validateFacilitatorBody } from "./facilitator";
import { loadRemoteFacilitatorReports, saveRemoteFacilitatorReports, supabaseConfigured } from "./supabase";

const FILE_PATH = path.join(process.cwd(), "data", "facilitator-reports.json");

let chain = Promise.resolve();
let warnedMissingRpc = false;

function warnRpc(error) {
  if (error?.code === "PGRST202") {
    if (!warnedMissingRpc) {
      warnedMissingRpc = true;
      console.warn("የፋሲሊቴተር ቅጾች በደመናው ላይ ገና የሉም። በዚህ መሳሪያ ላይ ይቀራሉ። supabase/schema.sql ን ያስኪዱ።");
    }
    return;
  }
  console.error(error);
}

function emptyStore() {
  return { reports: [] };
}

function normalizeStore(value) {
  const reports = Array.isArray(value?.reports)
    ? value.reports.map((report) => facilitatorRecord(report)).filter((report) => report.id && report.ownerId)
    : [];
  return { reports };
}

async function readFileStore() {
  try {
    return normalizeStore(JSON.parse(await readFile(FILE_PATH, "utf8")));
  } catch {
    return emptyStore();
  }
}

async function writeFileStore(store) {
  await mkdir(path.dirname(FILE_PATH), { recursive: true });
  const temporary = `${FILE_PATH}.${process.pid}.tmp`;
  await writeFile(temporary, JSON.stringify(store));
  await rename(temporary, FILE_PATH);
}

async function readStore() {
  if (supabaseConfigured()) {
    try {
      const remote = normalizeStore(await loadRemoteFacilitatorReports());
      if (remote.reports.length > 0) return remote;
    } catch (error) {
      warnRpc(error);
    }
  }
  return readFileStore();
}

async function writeStore(store) {
  const clean = normalizeStore(store);
  let fileSaved = false;
  let remoteSaved = false;
  let fileError = null;
  try {
    await writeFileStore(clean);
    fileSaved = true;
  } catch (error) {
    fileError = error;
  }
  if (supabaseConfigured()) {
    try {
      await saveRemoteFacilitatorReports(clean);
      remoteSaved = true;
    } catch (error) {
      warnRpc(error);
    }
  }
  if (!fileSaved && !remoteSaved) throw fileError || new Error("የፋሲሊቴተር ቅጹ አልተቀመጠም።");
  if (!fileSaved) console.error(fileError);
  return clean;
}

function withStore(mutator) {
  const run = chain.then(async () => {
    const store = await readStore();
    const result = await mutator(store);
    if (result?.save) await writeStore(store);
    return result?.value;
  });
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function visible(user, report) {
  return user.role === "admin" || report.ownerId === user.id;
}

export async function listFacilitatorReports(user) {
  return withStore(async (store) => ({
    value: store.reports
      .filter((report) => visible(user, report))
      .sort(
        (a, b) =>
          (b.reportDate || "").localeCompare(a.reportDate || "") ||
          (b.updatedAt || "").localeCompare(a.updatedAt || ""),
      ),
  }));
}

export async function getFacilitatorReport(user, id) {
  return withStore(async (store) => {
    const report = store.reports.find((item) => item.id === id);
    if (!report) return { value: { error: "ቅጹ አልተገኘም።", status: 404 } };
    if (!visible(user, report)) return { value: { error: "ይህ ቅጽ የእርስዎ አይደለም።", status: 403 } };
    return { value: { report } };
  });
}

export async function createFacilitatorReport(user, body) {
  return withStore(async (store) => {
    const error = validateFacilitatorBody(body);
    if (error) return { value: { error } };
    const now = new Date().toISOString();
    const fields = facilitatorBody(body);
    if (user.role !== "admin") fields.leaderComment = "";
    const report = facilitatorRecord({
      ...fields,
      id: randomBytes(16).toString("hex"),
      ownerId: user.id,
      ownerName: user.name,
      ownerEmail: user.email,
      createdAt: now,
      updatedAt: now,
    });
    store.reports.push(report);
    return { save: true, value: { report } };
  });
}

export async function updateFacilitatorReport(user, id, body) {
  return withStore(async (store) => {
    const report = store.reports.find((item) => item.id === id);
    if (!report) return { value: { error: "ቅጹ አልተገኘም።", status: 404 } };
    if (!visible(user, report)) return { value: { error: "ይህ ቅጽ የእርስዎ አይደለም።", status: 403 } };
    const error = validateFacilitatorBody(body);
    if (error) return { value: { error } };
    const fields = facilitatorBody(body);
    if (user.role !== "admin") fields.leaderComment = report.leaderComment;
    Object.assign(report, fields, {
      id: report.id,
      ownerId: report.ownerId,
      ownerName: report.ownerName,
      ownerEmail: report.ownerEmail,
      createdAt: report.createdAt,
      updatedAt: new Date().toISOString(),
    });
    return { save: true, value: { report } };
  });
}

export async function deleteFacilitatorReport(user, id) {
  return withStore(async (store) => {
    const report = store.reports.find((item) => item.id === id);
    if (!report) return { value: { error: "ቅጹ አልተገኘም።", status: 404 } };
    if (!visible(user, report)) return { value: { error: "ይህ ቅጽ የእርስዎ አይደለም።", status: 403 } };
    store.reports = store.reports.filter((item) => item.id !== id);
    return { save: true, value: { ok: true } };
  });
}
