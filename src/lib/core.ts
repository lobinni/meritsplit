export const VERSION = "meritsplit.v2";
export const LEGACY_VERSION = "meritsplit.v1";

const CHAIN_ID = Number(
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_CHAIN_ID || 61999
);

export type Json = Record<string, unknown>;

export {
  address,
  approvalRows,
  canonical,
  FORBIDDEN_PROVIDER_METHODS,
  ID_PREFIXES,
  isValidProjectId,
  sameAddress,
  sha,
} from "./pure.mjs";

import {
  address,
  approvalRows,
  canonical,
  FORBIDDEN_PROVIDER_METHODS,
  ID_PREFIXES,
  isValidProjectId,
  sameAddress,
  sha,
} from "./pure.mjs";

export function assertFinal(
  tx: Json,
  hash: string,
  contract: string,
  account: string
): void {
  const lifecycle = (tx?.lifecycle || {}) as Json;
  if (
    tx?.statusName !== "FINALIZED" ||
    lifecycle.state !== "finalized" ||
    lifecycle.outcome !== "accepted" ||
    tx?.txExecutionResultName !== "FINISHED_WITH_RETURN"
  ) {
    throw Error("Transaction is not finalized with successful execution.");
  }
  const identity = String(tx.hash || tx.txId || "").toLowerCase();
  if (
    identity !== hash.toLowerCase() ||
    !sameAddress(tx.to_address || tx.recipient, contract) ||
    !sameAddress(tx.from_address || tx.sender, account)
  ) {
    throw Error("Transaction identity mismatch.");
  }
}

export function decodeReturn(tx: Json, decode: (bytes: Uint8Array) => unknown): string {
  const receipts = (tx.consensus_data as Json | undefined)?.leader_receipt;
  let leaders = Array.isArray(receipts)
    ? receipts.filter((r: Json) => r.mode === "leader")
    : [];
  const lastLeader = tx.last_leader;
  if (lastLeader) {
    leaders = leaders.filter((r: Json) =>
      sameAddress((r.node_config as Json | undefined)?.address, lastLeader)
    );
  }
  if (leaders.length !== 1) {
    throw Error(
      "Finalized leader return unavailable or ambiguous; retain the transaction hash."
    );
  }
  const leader = leaders[0];
  if (leader.execution_result && leader.execution_result !== "SUCCESS") {
    throw Error("Finalized leader execution failed.");
  }
  const result = leader.result as Json | undefined;
  let bytes: Uint8Array;
  if (result?.status === "return" && Array.isArray((result.payload as Json)?.raw)) {
    bytes = Uint8Array.from((result.payload as Json).raw as number[]);
  } else if (typeof result === "string") {
    const encoded = Uint8Array.from(atob(result), (c) => c.charCodeAt(0));
    if (encoded[0] !== 0) throw Error("Contract did not return successfully.");
    bytes = encoded.slice(1);
  } else {
    throw Error("Finalized return unavailable; retain the transaction hash.");
  }
  const value = decode(bytes);
  if (typeof value !== "string") throw Error("Unexpected return type.");
  return value;
}

export async function verifyProject(project: Json): Promise<Json> {
  const config = project.config as Json;
  if (
    !project ||
    ![VERSION, LEGACY_VERSION].includes(String(config?.schema)) ||
    project.config_hash !== (await sha(canonical(config))) ||
    project.id !== ID_PREFIXES.project + (await sha(canonical(config)))
  ) {
    throw Error("Project commitment mismatch.");
  }
  if (config.schema === VERSION) {
    if (
      config.chain_id !== CHAIN_ID ||
      config.approval_rule !== "all_named_contributors" ||
      config.approval_seconds !== 86400 ||
      !Array.isArray(project.approval_events) ||
      !Array.isArray(project.final_approval_ids)
    ) {
      throw Error("Invalid contributor consent policy.");
    }
    address(config.contract);
    const counts = new Map<string, { count: number; approved: unknown }>();
    const events = project.approval_events as Json[];
    for (const [sequence, event] of events.entries()) {
      const { id, ...body } = event;
      if (
        id !== ID_PREFIXES.consent + (await sha(canonical(body))) ||
        event.sequence !== sequence ||
        event.domain !== VERSION + "/contributor-consent" ||
        event.project_id !== project.id ||
        event.config_hash !== project.config_hash ||
        event.chain_id !== config.chain_id ||
        event.contract !== config.contract ||
        !(config.roster as string[]).includes(String(event.author)) ||
        !(project.round_ids as string[]).includes(String(event.round_id)) ||
        typeof event.approved !== "boolean"
      ) {
        throw Error("Consent event binding mismatch.");
      }
      const key = String(event.round_id) + String(event.author);
      const previous = counts.get(key) || { count: 0, approved: undefined };
      if (previous.count >= 4 || previous.approved === event.approved) {
        throw Error("Invalid consent event sequence.");
      }
      counts.set(key, { count: previous.count + 1, approved: event.approved });
    }
  }
  return project;
}

/** Latest confirmation state of every roster member for the current round. */
export function currentApprovals(project: Json): Json[] {
  return approvalRows(project);
}



export async function finalHash(project: Json, round: Json): Promise<string> {
  const config = project.config as Json;
  if (config.schema === LEGACY_VERSION) {
    return sha(
      canonical({
        project_id: project.id,
        round_id: project.round_id,
        allocation: (round.assessment as Json).allocation,
      })
    );
  }
  const rows = approvalRows(project);
  if (
    rows.some((e) => e.approved !== true) ||
    canonical(project.final_approval_ids) !==
      canonical(rows.map((e) => e.id))
  ) {
    throw Error("Final decision lacks current contributor consents.");
  }
  return sha(
    canonical({
      domain: VERSION + "/final",
      chain_id: config.chain_id,
      contract: config.contract,
      project_id: project.id,
      config_hash: project.config_hash,
      round_id: project.round_id,
      approval_ids: project.final_approval_ids,
      allocation: (round.assessment as Json).allocation,
    })
  );
}

export async function verifyRound(receipt: Json, id: string): Promise<Json> {
  const { id: stored, ...body } = receipt;
  if (stored !== id || id !== ID_PREFIXES.round + (await sha(canonical(body)))) {
    throw Error("Round commitment mismatch.");
  }
  const assessment = receipt.assessment as Json;
  const bundle = receipt.bundle as Json;
  if (assessment.bundle_hash !== (await sha(canonical(bundle)))) {
    throw Error("Round commitment mismatch.");
  }
  const items = [
    ...(bundle.contributions as Json[]),
    ...(bundle.challenges as Json[]),
  ];
  for (const item of items) {
    const stored = (assessment.snapshots as Json)[String(item.id)];
    if (!stored) throw Error("Missing evidence snapshot.");
    const snapshot = stored as Json;
    if (
      snapshot.state === "verified" &&
      (snapshot.sha256 !== item.sha256 ||
        (await sha(String(snapshot.body))) !== item.sha256 ||
        snapshot.status !== 200)
    ) {
      throw Error("Evidence commitment mismatch.");
    }
  }
  if (assessment.verdict === "scored") {
    const rows = assessment.allocation as Json[];
    const roster = (bundle.config as Json).roster as string[];
    if (
      rows.length !== roster.length ||
      rows.some(
        (r, i) =>
          r.address !== roster[i] ||
          !Number.isInteger(r.basis_points) ||
          (r.basis_points as number) < 0
      ) ||
      rows.reduce((s, r) => s + (r.basis_points as number), 0) !== 10000
    ) {
      throw Error("Invalid allocation.");
    }
  }
  return receipt;
}

export interface AdapterDeps {
  createClient: (options: Json) => Json;
  chain: Json;
  toChecksumAddress: (value: string) => string;
  finalVariant: unknown;
  decode: (bytes: Uint8Array) => unknown;
  /** Provider wrapper that refuses every Snap request. */
  provider?: unknown;
}

/**
 * Methods that would install or query a MetaMask Snap. The desk must never
 * issue them: MetaMask on Studionet is the only wallet surface.
 */
function requestOf(provider: unknown): (args: Json) => Promise<unknown> {
  const candidate = provider as { request?: (args: Json) => Promise<unknown> };
  if (!candidate || typeof candidate.request !== "function") {
    throw Error("No browser wallet detected.");
  }
  const send = candidate.request.bind(candidate) as (args: Json) => Promise<unknown>;
  return (args) => {
    const method = String((args as Json)?.method || "");
    if (FORBIDDEN_PROVIDER_METHODS.includes(method)) {
      throw Error(
        `Refused to call ${method}. MetaMask on Studionet is the only wallet surface; no Snap is installed.`
      );
    }
    return send(args);
  };
}

export interface PendingTransaction {
  hash: string;
  contract: string;
  account: string;
  functionName: string;
  args: unknown[];
}

export class MeritAdapter {
  contract: string;
  provider: unknown;
  deps: AdapterDeps;
  reader: Json;
  writer?: Json;
  account?: string;
  version = "";

  /** Every provider call goes through this guard. */
  readonly request: (args: Json) => Promise<unknown>;

  constructor(contract: string, provider: unknown, deps: AdapterDeps) {
    this.contract = deps.toChecksumAddress(address(contract));
    this.provider = provider;
    this.deps = deps;
    this.request = requestOf(deps.provider || provider);
    this.reader = deps.createClient({ chain: deps.chain });
  }

  async identity(): Promise<void> {
    this.version = String(await this.read("get_version"));
    if (![VERSION, LEGACY_VERSION].includes(this.version)) {
      throw Error("This address does not run the expected contract version.");
    }
  }

  /**
   * Requests the account from the injected wallet and builds a writer client
   * for it. The SDK's own wallet helper is never called: it installs the
   * GenLayer MetaMask Snap, and the chain is already supplied at client
   * creation, so nothing has to be connected.
   */
  async connect(): Promise<string> {
    const accounts = (await this.request({ method: "eth_requestAccounts" })) as string[];
    if (!Array.isArray(accounts) || !accounts.length) {
      throw Error("No account was shared by the wallet.");
    }
    this.account = address(accounts[0]);
    this.writer = this.deps.createClient({
      chain: this.deps.chain,
      account: this.account,
      provider: this.deps.provider || this.provider,
    });
    await this.checkWallet();
    await this.identity();
    return this.account;
  }

  async checkWallet(): Promise<void> {
    const chain = BigInt(String(await this.request({ method: "eth_chainId" })));
    const accounts = (await this.request({ method: "eth_accounts" })) as string[];
    if (chain !== BigInt(CHAIN_ID)) {
      throw Error(`Wallet is on chain ${chain}. Switch to chain ${CHAIN_ID}.`);
    }
    if (!Array.isArray(accounts) || !accounts.length) {
      throw Error("No account is shared by the wallet. Unlock it and reconnect.");
    }
    if (address(accounts[0]) !== this.account) {
      throw Error(`Active account changed. Reconnect as ${this.account}.`);
    }
  }

  async read(functionName: string, args: unknown[] = []): Promise<unknown> {
    return (this.reader.readContract as (options: Json) => Promise<unknown>)({
      address: this.contract,
      functionName,
      args,
      transactionHashVariant: this.deps.finalVariant,
    });
  }

  async project(id: string): Promise<Json> {
    const parsed = JSON.parse(String(await this.read("get_project", [id]))) as Json;
    const project = await verifyProject(parsed);
    const config = project.config as Json;
    if (config.schema === VERSION && !sameAddress(config.contract, this.contract)) {
      throw Error("Project belongs to another contract.");
    }
    if (project.state === "finalized") {
      const round = await this.round(String(project.round_id));
      if (
        round.project_id !== project.id ||
        canonical((round.bundle as Json).config) !== canonical(config) ||
        project.final_hash !== (await finalHash(project, round))
      ) {
        throw Error("Finalized decision binding mismatch.");
      }
    }
    return project;
  }

  async round(id: string): Promise<Json> {
    return verifyRound(
      JSON.parse(String(await this.read("get_round", [id]))) as Json,
      id
    );
  }

  async write(
    functionName: string,
    args: unknown[],
    onSubmitted: (pending: PendingTransaction) => void
  ): Promise<{ pending: PendingTransaction; result: string }> {
    if (!this.writer) throw Error("Connect MetaMask first.");
    await this.checkWallet();
    await this.identity();
    const call = { address: this.contract, functionName, args };
    const estimate = this.writer.estimateTransactionFeesForWrite as
      | ((options: Json) => Promise<Json>)
      | undefined;
    const quote = estimate ? await estimate(call) : {};
    await this.checkWallet();
    const write = this.writer.writeContract as (options: Json) => Promise<string>;
    const hash = await write({
      ...call,
      ...(quote && Object.keys(quote).length
        ? { fees: { distribution: quote.distribution, feeValue: quote.feeValue } }
        : {}),
    });
    const pending: PendingTransaction = {
      hash,
      contract: this.contract,
      account: String(this.account),
      functionName,
      args: args.map((v) => (typeof v === "bigint" ? Number(v) : v)),
    };
    onSubmitted(pending);
    const result = await this.finish(pending);
    return { pending, result };
  }

  async finish(pending: PendingTransaction): Promise<string> {
    if (!sameAddress(pending.contract, this.contract)) {
      throw Error("Pending transaction belongs to another contract.");
    }
    const wait = this.reader.waitForTransactionReceipt as
      | ((options: Json) => Promise<Json>)
      | undefined;
    if (!wait) throw Error("Transaction receipt polling is unavailable.");
    const tx = await wait({
      hash: pending.hash,
      waitUntil: "finalized",
      fullTransaction: true,
      retries: 180,
      interval: 3000,
    });
    assertFinal(tx, pending.hash, this.contract, pending.account);
    const result = decodeReturn(tx, this.deps.decode);
    await this.verifyResult(pending, result);
    return result;
  }

  /** Re-reads state after a finalized write and checks it against the request. */
  private async verifyResult(
    pending: PendingTransaction,
    result: string
  ): Promise<void> {
    const args = pending.args;
    const fn = pending.functionName;
    if (fn === "create_project") {
      if (!isValidProjectId(result)) throw Error("Invalid project ID.");
      const project = await this.project(result);
      const config = project.config as Json;
      const roster = (JSON.parse(String(args[2])) as string[])
        .map(address)
        .sort();
      const rubric = (JSON.parse(String(args[3])) as string[]).map((v) => v.trim());
      if (
        config.title !== String(args[0]).trim() ||
        config.objective !== String(args[1]).trim() ||
        canonical(config.roster) !== canonical(roster) ||
        canonical(config.rubric) !== canonical(rubric) ||
        config.submission_deadline !== Number(args[4]) ||
        config.challenge_seconds !== Number(args[5]) ||
        config.owner !== pending.account
      ) {
        throw Error("Stored project does not match the request.");
      }
      return;
    }
    if (!args.length) return;
    const project = await this.project(String(args[0]));
    if (fn === "submit_contribution") {
      const item = (project.contributions as Json[]).find((c) => c.id === result);
      if (!item || item.author !== pending.account || item.claim !== String(args[1]).trim()) {
        throw Error("Stored contribution does not match the request.");
      }
      return;
    }
    if (fn === "challenge_allocation") {
      const item = (project.challenges as Json[]).find((c) => c.id === result);
      if (!item || item.author !== pending.account || item.target !== address(String(args[1]))) {
        throw Error("Stored challenge does not match the request.");
      }
      return;
    }
    if (fn === "assess_project") {
      if (!(project.round_ids as string[]).includes(result)) {
        throw Error("Stored round does not match the request.");
      }
      return;
    }
    if (fn === "set_approval") {
      const event = (project.approval_events as Json[]).find((e) => e.id === result);
      if (!event || event.author !== pending.account || event.round_id !== args[1]) {
        throw Error("Stored confirmation does not match the request.");
      }
      return;
    }
    if (fn === "finalize_project") {
      if (project.state !== "finalized" || project.final_hash !== result) {
        throw Error("Stored final decision does not match the request.");
      }
      return;
    }
    if (fn === "recover_project") {
      if (project.state !== "closed" || project.id !== result) {
        throw Error("Stored recovery does not match the request.");
      }
    }
  }
}
