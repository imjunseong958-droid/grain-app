import { useState } from "react";
import type { ChatMessage } from "../types/grain";

interface MessageBubbleProps {
  message: ChatMessage;
}

interface ContentBlock {
  id: string;
  kind: "text" | "code";
  lang?: string;
  body: string;
}

function parseBlocks(content: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = regex.exec(content);
  while (match !== null) {
    if (match.index > lastIndex) {
      blocks.push({
        id: `txt-${lastIndex}`,
        kind: "text",
        body: content.slice(lastIndex, match.index),
      });
    }
    blocks.push({
      id: `code-${match.index}`,
      kind: "code",
      lang: match[1] || "text",
      body: match[2].trimEnd(),
    });
    lastIndex = match.index + match[0].length;
    match = regex.exec(content);
  }
  if (lastIndex < content.length) {
    blocks.push({ id: `txt-${lastIndex}`, kind: "text", body: content.slice(lastIndex) });
  }
  return blocks;
}

function CodeBlock({ lang, body }: { lang: string; body: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    void navigator.clipboard?.writeText(body);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };
  return (
    <div className="my-2 overflow-hidden rounded-lg border border-white/[0.08] bg-[#0a0a0e]">
      <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.03] px-3 py-1.5 text-[11px] text-zinc-400">
        <span className="font-mono">{lang}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="rounded px-1.5 py-0.5 text-[10px] text-zinc-400 transition hover:bg-white/[0.08] hover:text-zinc-100"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed text-zinc-200">
        <code>{body}</code>
      </pre>
    </div>
  );
}

export function MessageBubble({ message }: MessageBubbleProps) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[78%] rounded-2xl rounded-br-sm border border-violet-500/20 bg-violet-500/15 px-4 py-2.5 text-sm leading-relaxed text-zinc-100 shadow-sm">
          <div className="whitespace-pre-wrap">{message.content}</div>
        </div>
      </div>
    );
  }

  const blocks = parseBlocks(message.content);
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-violet-500/15 text-xs font-bold text-violet-300">
        ◆
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm leading-relaxed text-zinc-200">
          {blocks.map((b) =>
            b.kind === "code" ? (
              <CodeBlock key={b.id} lang={b.lang ?? "text"} body={b.body} />
            ) : (
              <div key={b.id} className="whitespace-pre-wrap">
                {b.body
                  .split("\n")
                  .map((line, offset) => ({ line, key: `${b.id}-${offset}-${line.slice(0, 12)}` }))
                  .map(({ line, key }) =>
                    line.startsWith("[Verified]") ? (
                      <div key={key} className="my-0.5 flex items-baseline gap-2">
                        <span className="inline-flex shrink-0 items-center rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          ✓ Verified
                        </span>
                        <span>{line.slice("[Verified]".length).trim()}</span>
                      </div>
                    ) : (
                      <div key={key}>{line || "\u00A0"}</div>
                    ),
                  )}
              </div>
            ),
          )}
        </div>
        {message.latencyMs !== undefined || message.dynamics ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-zinc-500">
            {message.latencyMs !== undefined ? <span>{message.latencyMs.toFixed(1)} ms</span> : null}
            <span>· KV {message.kvCacheBytes ?? 0} B</span>
            {message.dynamics ? (
              <>
                <span>· H¹ {message.dynamics.h1_obstruction.toFixed(3)}</span>
                <span>· FM hits {message.dynamics.retrieval_hits}</span>
                <span>· patches {message.dynamics.patch_count}</span>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
