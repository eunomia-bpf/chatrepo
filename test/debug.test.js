const { test } = require("uvu");
const assert = require("uvu/assert");

const { createTrace, parseDebugFlag, redact, envDebugEnabled } = require("../src/debug.js");

test("parseDebugFlag splits a leading /debug", () => {
  assert.equal(parseDebugFlag(" /debug how to install?"), { debug: true, question: "how to install?" });
  assert.equal(parseDebugFlag(" how to /debug it?"), { debug: false, question: " how to /debug it?" });
  assert.equal(parseDebugFlag(" /debugger"), { debug: false, question: " /debugger" });
});

test("CHATREPO_DEBUG enables logging", () => {
  assert.ok(envDebugEnabled({ CHATREPO_DEBUG: "1" }));
  assert.not.ok(envDebugEnabled({ CHATREPO_DEBUG: "0" }));
  assert.not.ok(envDebugEnabled({}));
});

test("secrets are masked", () => {
  const env = { GPT_KEY: "my-secret-key" };
  const out = redact("key=my-secret-key token=sk-abcdefghijklmnopqrstuv", env);
  assert.not.ok(out.includes("my-secret-key"));
  assert.not.ok(out.includes("sk-abcdefghijklmnopqrstuv"));
});

test("trace is off by default", () => {
  const lines = [];
  const trace = createTrace({ env: {}, log: (l) => lines.push(l) });
  trace.add("query", "q");
  assert.equal(trace.entries(), []);
  assert.equal(trace.render(), "");
  assert.equal(lines, []);
});

test("/debug renders the trace into the answer, env logs it", () => {
  const lines = [];
  const env = { CHATREPO_DEBUG: "1", GPT_KEY: "my-secret-key" };
  const trace = createTrace({ inComment: true, env, log: (l) => lines.push(l) });
  trace.add("query", "how to install?");
  trace.add("messages", [{ role: "user", content: "uses my-secret-key" }]);
  const md = trace.render();
  assert.ok(md.includes("<details><summary>Debug trace</summary>"));
  assert.ok(md.includes("how to install?"));
  assert.not.ok(md.includes("my-secret-key"));
  assert.is(lines.length, 2);
});

test("env-only debugging does not post the trace", () => {
  const trace = createTrace({ env: { CHATREPO_DEBUG: "1" }, log: () => {} });
  trace.add("query", "q");
  assert.is(trace.entries().length, 1);
  assert.equal(trace.render(), "");
});

test.run();
