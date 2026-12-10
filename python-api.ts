import { spawn, type ChildProcess } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { createServerFn } from "@tanstack/react-start";

export type PythonRun = {
  id: string;
  running: boolean;
  stopped: boolean;
  code: number | null;
  stdout: string;
  stderr: string;
};

const MAX_SOURCE = 200_000;
const MAX_OUTPUT = 80_000;

type Job = PythonRun & { child: ChildProcess; dir: string };

const jobs = new Map<string, Job>();

function tail(value: string, chunk: string): string {
  const next = value + chunk;
  return next.length > MAX_OUTPUT ? next.slice(next.length - MAX_OUTPUT) : next;
}

function safeName(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? "main.py";
  const clean = base.replace(/[^\w.\-]/g, "_");
  return clean.toLowerCase().endsWith(".py") ? clean.slice(0, 80) : "main.py";
}

function view(job: Job): PythonRun {
  return { id: job.id, running: job.running, stopped: job.stopped, code: job.code, stdout: job.stdout, stderr: job.stderr };
}

function kill(job: Job) {
  if (!job.running) return;
  job.stopped = true;
  const pid = job.child.pid;
  if (!pid) return;
  try {
    process.kill(-pid, "SIGTERM");
  } catch {
    try {
      job.child.kill("SIGTERM");
    } catch {
      /* already gone */
    }
  }
  setTimeout(() => {
    if (!job.running) return;
    try {
      process.kill(-pid, "SIGKILL");
    } catch {
      try {
        job.child.kill("SIGKILL");
      } catch {
        /* already gone */
      }
    }
  }, 400);
}

export const startPython = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as { source?: unknown; filename?: unknown }) : {};
    const source = typeof raw.source === "string" ? raw.source : "";
    if (!source.trim()) throw new Error("Chưa có mã Python.");
    if (source.length > MAX_SOURCE) throw new Error("File dài quá 200 KB.");
    return { source, filename: safeName(typeof raw.filename === "string" ? raw.filename : "main.py") };
  })
  .handler(async ({ data }): Promise<PythonRun> => {
    for (const job of jobs.values()) {
      if (job.running) kill(job);
    }
    const dir = await mkdtemp(join(tmpdir(), "honamduy-py-"));
    const file = join(dir, data.filename);
    await writeFile(file, data.source, "utf8");
    const child = spawn("python3", ["-I", "-u", file], {
      cwd: dir,
      detached: true,
      env: {
        PATH: process.env.PATH ?? "/usr/bin:/bin",
        LANG: "C.UTF-8",
        PYTHONIOENCODING: "utf-8",
        PYTHONDONTWRITEBYTECODE: "1",
      },
    });
    const job: Job = {
      id: randomUUID(),
      running: true,
      stopped: false,
      code: null,
      stdout: "",
      stderr: "",
      child,
      dir,
    };
    jobs.set(job.id, job);
    child.stdout?.setEncoding("utf8");
    child.stderr?.setEncoding("utf8");
    child.stdout?.on("data", (chunk: string) => {
      job.stdout = tail(job.stdout, chunk);
    });
    child.stderr?.on("data", (chunk: string) => {
      job.stderr = tail(job.stderr, chunk);
    });
    child.on("error", (error) => {
      job.running = false;
      job.stderr = tail(job.stderr, error.message);
    });
    child.on("close", (code) => {
      job.running = false;
      job.code = code;
      void rm(dir, { recursive: true, force: true });
    });
    return view(job);
  });

export const readPython = createServerFn({ method: "GET" })
  .validator((input: unknown) => {
    const id = input && typeof input === "object" ? (input as { id?: unknown }).id : "";
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Phiên chạy không hợp lệ.");
    return id;
  })
  .handler(async ({ data }): Promise<PythonRun | null> => {
    const job = jobs.get(data);
    return job ? view(job) : null;
  });

export const stopPython = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const id = input && typeof input === "object" ? (input as { id?: unknown }).id : "";
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Phiên chạy không hợp lệ.");
    return id;
  })
  .handler(async ({ data }): Promise<PythonRun | null> => {
    const job = jobs.get(data);
    if (!job) return null;
    kill(job);
    return view(job);
  });
