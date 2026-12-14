const { test } = require("uvu");
const assert = require("uvu/assert");

const { buildAnswerPrompt } = require("../src/prompt.js");

const items = Array.from({ length: 12 }, (_, i) => ({
  name: `f${i}.c`, path: `src/f${i}.c`, html_url: `https://example.com/f${i}`,
}));

test("results are numbered from 1 for citations", () => {
  const p = buildAnswerPrompt(items, "q");
  assert.ok(p.includes("[1] Name:f0.c"));
  assert.ok(p.includes("[2] Name:f1.c"));
  assert.ok(p.includes("[12] Name:f11.c"));
  assert.not.ok(p.includes("[01]"));
  assert.not.ok(p.includes("[111]"));
});

test("the question is part of the prompt", () => {
  const p = buildAnswerPrompt(items.slice(0, 1), "how do I build the docs?");
  assert.ok(p.includes("Query: how do I build the docs?"));
});

test("issue-type results use the title", () => {
  const p = buildAnswerPrompt([{ title: "Bug", html_url: "u" }], "q");
  assert.ok(p.includes("[1] Title:Bug URL:u"));
});

test.run();
