import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export function defaultSocketPath(): string {
  return process.env.GRAIND_SOCKET || "/tmp/graind.sock";
}

export function defaultPidFilePath(): string {
  return process.env.GRAIND_PID || "/tmp/graind.pid";
}

function isExecutableFile(filePath: string): boolean {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return false;
    fs.accessSync(filePath, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function findOnPath(binName: string): string | null {
  const pathEnv = process.env.PATH ?? "";
  for (const dir of pathEnv.split(path.delimiter)) {
    if (!dir) continue;
    const candidate = path.join(dir, binName);
    if (isExecutableFile(candidate)) return candidate;
  }
  return null;
}

export function discoverGraindBinary(explicit?: string): string | null {
  if (explicit && isExecutableFile(explicit)) return explicit;
  if (process.env.GRAIND_BIN && isExecutableFile(process.env.GRAIND_BIN)) {
    return process.env.GRAIND_BIN;
  }
  const onPath = findOnPath("graind");
  if (onPath) return onPath;

  const home = os.homedir();
  const cwd = process.cwd();
  const candidates = [
    path.resolve(cwd, "../grain-engine/target/release/graind"),
    path.resolve(cwd, "../grain-engine/target/debug/graind"),
    path.resolve(cwd, "../../grain-engine/target/release/graind"),
    path.resolve(cwd, "../../grain-engine/target/debug/graind"),
    path.join(home, "grain-engine/target/release/graind"),
    path.join(home, "grain-engine/target/debug/graind"),
    path.join(home, ".local/bin/graind"),
    path.resolve(cwd, "../grain-cog/target/release/graind"),
    path.resolve(cwd, "../grain-cog/target/debug/graind"),
    path.resolve(cwd, "../../grain-cog/target/release/graind"),
    path.resolve(cwd, "../../grain-cog/target/debug/graind"),
    path.join(home, "grain-cog/target/release/graind"),
    path.join(home, "grain-cog/target/debug/graind"),
  ];
  for (const candidate of candidates) {
    if (isExecutableFile(candidate)) return candidate;
  }
  return null;
}

export function discoverGrainCliBinary(explicit?: string): string | null {
  if (explicit && isExecutableFile(explicit)) return explicit;
  if (process.env.GRAIN_CLI_BIN && isExecutableFile(process.env.GRAIN_CLI_BIN)) {
    return process.env.GRAIN_CLI_BIN;
  }
  const onPath = findOnPath("grain");
  if (onPath) return onPath;

  const home = os.homedir();
  const cwd = process.cwd();
  const candidates = [
    path.resolve(cwd, "../grain-cli/bin/grain"),
    path.resolve(cwd, "../../grain-cli/bin/grain"),
    path.join(home, "grain-cli/bin/grain"),
  ];
  for (const candidate of candidates) {
    if (isExecutableFile(candidate)) return candidate;
  }
  return null;
}
