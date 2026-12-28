import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface GitFileStatus {
  code: string;
  path: string;
}

export interface WorkspaceGitSnapshot {
  isGitRepo: boolean;
  root: string;
  branch: string;
  files: GitFileStatus[];
  diff: string;
  error?: string;
}

export async function inspectWorkspaceGit(root: string): Promise<WorkspaceGitSnapshot> {
  try {
    const { stdout: statusOut } = await execFileAsync(
      "git",
      ["status", "--porcelain=v1", "-b"],
      { cwd: root, maxBuffer: 2 * 1024 * 1024 },
    );
    const lines = statusOut.split("\n").filter(Boolean);
    let branch = "HEAD";
    const files: GitFileStatus[] = [];

    for (const line of lines) {
      if (line.startsWith("## ")) {
        branch = line.slice(3).split("...")[0]?.trim() || "HEAD";
      } else if (line.length >= 4) {
        files.push({
          code: line.slice(0, 2).trim() || "M",
          path: line.slice(3).trim(),
        });
      }
    }

    const { stdout: diffOut } = await execFileAsync("git", ["diff", "--no-color"], {
      cwd: root,
      maxBuffer: 4 * 1024 * 1024,
    });

    return {
      isGitRepo: true,
      root,
      branch,
      files,
      diff: diffOut,
    };
  } catch (err) {
    return {
      isGitRepo: false,
      root,
      branch: "",
      files: [],
      diff: "",
      error: (err as Error).message,
    };
  }
}
