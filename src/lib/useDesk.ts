import { useCallback, useEffect, useRef, useState } from "react";
import { browserProvider, guardProvider, makeAdapter } from "./adapter";
import {
  approvalRows,
  canonical,
  sha,
  LEGACY_VERSION,
  type MeritAdapter,
  type Json,
  type PendingTransaction,
} from "./core";
import {
  deployment,
  explorerUrl,
  isAddress,
  resolveContractAddress,
  storeAddress,
} from "./config";

export type Tone = "idle" | "busy" | "ok" | "error";

export interface StatusState {
  text: string;
  tone: Tone;
}

export interface ContributionInput {
  claim: string;
  url: string;
  sha256: string;
}

export interface ProjectInput {
  title: string;
  objective: string;
  roster: string[];
  rubric: string[];
  submissionDeadline: number;
  challengeSeconds: number;
}

export interface ChallengeInput {
  target: string;
  reason: string;
  url: string;
  sha256: string;
}

const PAGE_SIZE = 10;
const PENDING_KEY = "meritsplit.pending.v1";
const PROJECTS_KEY = "meritsplit.projects.v1";

function readPending(): PendingTransaction | null {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    return raw ? (JSON.parse(raw) as PendingTransaction) : null;
  } catch {
    return null;
  }
}

function writePending(value: PendingTransaction | null): void {
  try {
    if (value) localStorage.setItem(PENDING_KEY, JSON.stringify(value));
    else localStorage.removeItem(PENDING_KEY);
  } catch {
    /* storage is optional */
  }
}

export function useDesk() {
  const [address, setAddress] = useState(() => resolveContractAddress());
  const [field, setField] = useState(() => resolveContractAddress());
  const [adapter, setAdapter] = useState<MeritAdapter | null>(null);
  const [account, setAccount] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<StatusState>(() =>
    resolveContractAddress()
      ? {
          text: "Verifying the recorded contract identity…",
          tone: "busy",
        }
      : {
          text: "No contract address is configured yet. Paste the address of your deployed contract to open the registry.",
          tone: "idle",
        }
  );
  const [tx, setTx] = useState<PendingTransaction | null>(() => readPending());
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<Json[]>([]);
  const [project, setProject] = useState<Json | null>(null);
  const [round, setRound] = useState<Json | null>(null);
  const [creating, setCreating] = useState(false);
  const generation = useRef(0);

  const say = useCallback((text: string, tone: Tone = "idle") => {
    setStatus({ text, tone });
  }, []);

  const run = useCallback(
    async (work: () => Promise<void>) => {
      if (busy) return;
      setBusy(true);
      try {
        await work();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);
        say(message, "error");
      } finally {
        setBusy(false);
      }
    },
    [busy, say]
  );

  const refresh = useCallback(
    async (client: MeritAdapter, offset: number) => {
      const token = ++generation.current;
      const ids = JSON.parse(
        String(await client.read("list_projects", [offset, PAGE_SIZE]))
      ) as string[];
      const loaded = await Promise.all(
        ids.map((id) => client.project(id).catch(() => null))
      );
      if (token !== generation.current) return;
      setItems(loaded.filter((p): p is Json => Boolean(p)));
      try {
        localStorage.setItem(PROJECTS_KEY, JSON.stringify(loaded.filter(Boolean)));
      } catch {
        /* storage is optional */
      }
    },
    []
  );

  const applyAddress = useCallback(
    (raw: string) =>
      run(async () => {
        const next = raw.trim();
        if (!isAddress(next)) {
          throw new Error(
            "Enter a valid contract address — forty hexadecimal characters after 0x."
          );
        }
        const token = ++generation.current;
        say("Loading contract identity…", "busy");
        const handle = await makeAdapter(next, browserProvider());
        // All wallet calls are made through the guarded provider.
        (handle.adapter as unknown as { provider: unknown }).provider = guardProvider(
          browserProvider()
        );
        await handle.adapter.identity();
        if (token !== generation.current) return;
        setAdapter(handle.adapter);
        setAddress(next);
        storeAddress(next);
        setItems([]);
        setProject(null);
        setRound(null);
        setPage(0);
        await refresh(handle.adapter, 0);
        say(
          `Contract responded with version ${handle.adapter.version}. Read-only registry ready.`,
          "ok"
        );
      }),
    [refresh, run, say]
  );

  const hasWallet = typeof window !== "undefined" && Boolean((window as any).ethereum);

  const connect = useCallback(
    () =>
      run(async () => {
        if (!adapter) throw new Error("Set a contract address first.");
        if (!hasWallet) {
          throw new Error(
            "MetaMask is not detected. Open the desk in a browser where MetaMask is available — only the GenLayer Studionet network, chain 61999, is required."
          );
        }
        const who = await adapter.connect();
        setAccount(who);
        say(
          `MetaMask connected as ${who}. Every write is signed by this account on ` +
            `${deployment.networkName || deployment.network} · ${deployment.chainId}.`,
          "ok"
        );
      }),
    [adapter, hasWallet, run, say]
  );

  const addNetwork = useCallback(
    () =>
      run(async () => {
        const provider = guardProvider(browserProvider()) as
          | { request: (args: Json) => Promise<unknown> }
          | undefined;
        if (!provider) {
          throw new Error(
            "MetaMask is not detected. Open the desk in a browser where MetaMask is available — only the GenLayer Studionet network, chain 61999, is required."
          );
        }
        const hexId = `0x${deployment.chainId.toString(16)}`;
        try {
          await provider.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: hexId }],
          });
        } catch (error) {
          const code = (error as { code?: number }).code;
          if (code !== 4902 && code !== -32603) throw error;
          await provider.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: hexId,
                chainName: deployment.networkName || deployment.network,
                rpcUrls: [deployment.rpcUrl],
                nativeCurrency: {
                  name: deployment.currency || "GEN",
                  symbol: deployment.currency || "GEN",
                  decimals: 18,
                },
                blockExplorerUrls: [deployment.explorer],
              },
            ],
          });
        }
        say(
          `MetaMask is on ${deployment.networkName || deployment.network} · ${deployment.chainId}.`,
          "ok"
        );
      }),
    [run, say]
  );

  const loadProject = useCallback(
    async (id: string) => {
        if (!adapter) throw new Error("Set a contract address first.");
        const token = ++generation.current;
        const loaded = await adapter.project(id);
        const receipt =
          loaded.round_id && loaded.state !== "collecting"
            ? await adapter.round(String(loaded.round_id)).catch(() => null)
            : null;
        if (token !== generation.current) return;
        setProject(loaded);
        setRound(receipt);
        setCreating(false);
      say(`Opened ${id}. Current state: ${String(loaded.state)}.`, "ok");
    },
    [adapter, say]
  );

  const openProject = useCallback(
    (id: string) => run(() => loadProject(id)),
    [loadProject, run]
  );

  const closeProject = useCallback(() => {
    setProject(null);
    setRound(null);
    setCreating(false);
    say("Workspace cleared. The registry remains available.", "idle");
  }, [say]);

  const gotoPage = useCallback(
    (next: number) =>
      run(async () => {
        if (!adapter) throw new Error("Set a contract address first.");
        const offset = Math.max(0, next) * PAGE_SIZE;
        setPage(Math.max(0, next));
        await refresh(adapter, offset);
      }),
    [adapter, refresh, run]
  );

  const trackWrite = useCallback(
    (pending: PendingTransaction) => {
      setTx(pending);
      writePending(pending);
      say("Transaction submitted. Waiting for finalization…", "busy");
    },
    [say]
  );

  const afterWrite = useCallback(
    async (label: string) => {
      if (!adapter) return;
      writePending(null);
      setTx(null);
      await refresh(adapter, page * PAGE_SIZE);
      say(`${label} finalized and verified against contract state.`, "ok");
    },
    [adapter, page, refresh, say]
  );

  const createProject = useCallback(
    (input: ProjectInput) =>
      run(async () => {
        if (!adapter) throw new Error("Set a contract address first.");
        const { result } = await adapter.write(
          "create_project",
          [
            input.title,
            input.objective,
            JSON.stringify(input.roster),
            JSON.stringify(input.rubric),
            input.submissionDeadline,
            input.challengeSeconds,
          ],
          trackWrite
        );
        await afterWrite("Project creation");
        await loadProject(result);
      }),
    [adapter, afterWrite, loadProject, run, trackWrite]
  );

  const submitContribution = useCallback(
    (input: ContributionInput) =>
      run(async () => {
        if (!adapter || !project) throw new Error("Open a project first.");
        await adapter.write(
          "submit_contribution",
          [String(project.id), input.claim, input.url, input.sha256],
          trackWrite
        );
        await afterWrite("Contribution");
        await loadProject(String(project.id));
      }),
    [adapter, afterWrite, loadProject, project, run, trackWrite]
  );

  const raiseChallenge = useCallback(
    (input: ChallengeInput) =>
      run(async () => {
        if (!adapter || !project) throw new Error("Open a project first.");
        await adapter.write(
          "challenge_allocation",
          [String(project.id), input.target, input.reason, input.url, input.sha256],
          trackWrite
        );
        await afterWrite("Challenge");
        await loadProject(String(project.id));
      }),
    [adapter, afterWrite, loadProject, project, run, trackWrite]
  );

  const runAssessment = useCallback(
    () =>
      run(async () => {
        if (!adapter || !project) throw new Error("Open a project first.");
        await adapter.write("assess_project", [String(project.id)], trackWrite);
        await afterWrite("Assessment");
        await loadProject(String(project.id));
      }),
    [adapter, afterWrite, loadProject, project, run, trackWrite]
  );

  const recordConsent = useCallback(
    (approved: boolean) =>
      run(async () => {
        if (!adapter || !project) throw new Error("Open a project first.");
        await adapter.write(
          "set_approval",
          [String(project.id), String(project.round_id), approved],
          trackWrite
        );
        await afterWrite(approved ? "Confirmation" : "Withdrawal");
        await loadProject(String(project.id));
      }),
    [adapter, afterWrite, loadProject, project, run, trackWrite]
  );

  const finalize = useCallback(
    () =>
      run(async () => {
        if (!adapter || !project) throw new Error("Open a project first.");
        const { result } = await adapter.write(
          "finalize_project",
          [String(project.id)],
          trackWrite
        );
        await afterWrite("Final decision");
        await loadProject(String(project.id));
        say(`Decision sealed. Final hash ${result}.`, "ok");
      }),
    [adapter, afterWrite, loadProject, project, run, say, trackWrite]
  );

  const recover = useCallback(
    () =>
      run(async () => {
        if (!adapter || !project) throw new Error("Open a project first.");
        await adapter.write("recover_project", [String(project.id)], trackWrite);
        await afterWrite("Recovery");
        await loadProject(String(project.id));
      }),
    [adapter, afterWrite, loadProject, project, run, trackWrite]
  );

  const resume = useCallback(
    () =>
      run(async () => {
        const pending = tx || readPending();
        if (!adapter || !pending) throw new Error("No pending transaction.");
        if (pending.functionName === "create_project") {
          const id = await adapter.finish(pending);
          await afterWrite("Project creation");
          await loadProject(id);
          return;
        }
        await adapter.finish(pending);
        await afterWrite("Pending write");
        await loadProject(String(pending.args[0]));
      }),
    [adapter, afterWrite, loadProject, run, tx]
  );

  const exportPack = useCallback(() => {
    if (!project) return;
    const pack = {
      project,
      round,
      exportedAt: new Date().toISOString(),
      contract: address,
      network: deployment.network,
      chainId: deployment.chainId,
    };
    const blob = new Blob([JSON.stringify(pack, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `meritsplit-${String(project.id)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    say("Evidence pack downloaded to your device.", "ok");
  }, [address, project, round, say]);

  const hashFile = useCallback(async (file: File): Promise<string> => {
    const buffer = await file.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", buffer);
    return [...new Uint8Array(digest)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("");
  }, []);

  useEffect(() => {
    const stored = resolveContractAddress();
    if (stored && !adapter) void applyAddress(stored);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = project ? approvalRows(project) : [];
  const approvedCount = rows.filter((r) => r.approved === true).length;

  return {
    address,
    field,
    setField,
    adapter,
    account,
    busy,
    status,
    tx,
    items,
    project,
    round,
    creating,
    setCreating,
    page,
    pages: Math.max(1, Math.ceil(items.length / PAGE_SIZE)),
    rows,
    approvedCount,
    say,
    run,
    applyAddress,
    connect,
    addNetwork,
    hasWallet,
    openProject,
    closeProject,
    gotoPage,
    createProject,
    submitContribution,
    raiseChallenge,
    runAssessment,
    recordConsent,
    finalize,
    recover,
    resume,
    exportPack,
    hashFile,
    explorerUrl,
    canonical,
    sha,
    legacy: LEGACY_VERSION,
    deployment,
  };
}

export type Desk = ReturnType<typeof useDesk>;
