import assert from "node:assert/strict";
import test from "node:test";

const { canonical, sha, address, sameAddress, approvalRows } = await import(
  "../src/lib/pure.mjs"
);

test("canonical encoding is stable regardless of key order", () => {
  const a = canonical({ b: 1, a: { d: 2, c: 3 } });
  const b = canonical({ a: { c: 3, d: 2 }, b: 1 });
  assert.equal(a, b);
  assert.equal(a, '{"a":{"c":3,"d":2},"b":1}');
});

test("canonical encoding keeps array order", () => {
  assert.equal(canonical([3, 1, 2]), "[3,1,2]");
});

test("sha matches the published digest of the empty string", async () => {
  assert.equal(
    await sha(""),
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
  );
});

test("address normalises and rejects malformed values", () => {
  const value = "0xAb5801a7d398351b8be11c439e05c5b3259aec9b";
  assert.equal(address(value), value.toLowerCase());
  assert.throws(() => address("0x1234"));
  assert.throws(() => address("0x0000000000000000000000000000000000000000"));
  assert.throws(() => address(42));
});

test("sameAddress tolerates invalid input", () => {
  assert.equal(sameAddress(undefined, undefined), false);
  assert.equal(
    sameAddress(
      "0xAb5801a7d398351b8be11c439e05c5b3259aec9b",
      "0xab5801a7d398351b8be11c439e05c5b3259aec9b"
    ),
    true
  );
});

function projectFixture() {
  const roster = [
    "0x1111111111111111111111111111111111111111",
    "0x2222222222222222222222222222222222222222",
  ];
  return {
    id: "msp_x",
    round_id: "msr_1",
    config: { roster },
    approval_events: [
      { round_id: "msr_1", author: roster[0], approved: true, id: "msa_1" },
      { round_id: "msr_0", author: roster[1], approved: false, id: "msa_0" },
      { round_id: "msr_1", author: roster[1], approved: false, id: "msa_2" },
    ],
  };
}

test("approval rows report the latest state for the current round", () => {
  const rows = approvalRows(projectFixture());
  assert.equal(rows.length, 2);
  assert.equal(rows[0].approved, true);
  assert.equal(rows[1].approved, false);
});

test("approval rows are empty for a project without consent events", () => {
  const rows = approvalRows({
    config: { roster: ["0x1111111111111111111111111111111111111111"] },
    approval_events: [],
  });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].approved, undefined);
});



test("identifier prefixes match the deployed contract", async () => {
  const { ID_PREFIXES, isValidProjectId } = await import("../src/lib/pure.mjs");
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../contracts/merit_split.py", import.meta.url), "utf8");

  for (const prefix of Object.values(ID_PREFIXES)) {
    assert.ok(source.includes(`"${prefix}" + sha(`), `contract must emit ${prefix}`);
  }
  assert.ok(!source.includes('"csp_'), "legacy project prefix must be gone");
  assert.ok(!source.includes('"csa_'), "legacy consent prefix must be gone");
  assert.ok(!source.includes('"csr_'), "legacy round prefix must be gone");
});

test("a returned project identifier is accepted only with the full hash", async () => {
  const { ID_PREFIXES, isValidProjectId } = await import("../src/lib/pure.mjs");
  const digest = "a".repeat(64);
  assert.equal(isValidProjectId(`${ID_PREFIXES.project}${digest}`), true);
  assert.equal(isValidProjectId(`csp_${digest}`), false, "legacy prefix must be rejected");
  assert.equal(isValidProjectId(`${ID_PREFIXES.project}${digest.slice(0, 63)}`), false);
  assert.equal(isValidProjectId(`${ID_PREFIXES.project}${"A".repeat(64)}`), false);
  assert.equal(isValidProjectId(`${ID_PREFIXES.contribution}${digest}`), false);
  assert.equal(isValidProjectId(""), false);
});
