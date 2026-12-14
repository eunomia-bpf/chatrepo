const { test } = require("uvu");
const assert = require("uvu/assert");
const nock = require("nock");
nock.disableNetConnect();

const { docsgptConfig, askDocsGPT, renderSources } = require("../src/docsgpt.js");

test("DocsGPT is off unless DOCSGPT_API_URL is set", () => {
  assert.is(docsgptConfig({}), null);
  assert.equal(docsgptConfig({ DOCSGPT_API_URL: "https://gptcloud.arc53.com/" }), {
    url: "https://gptcloud.arc53.com",
    apiKey: undefined,
  });
});

test("the api key is only sent when configured", async () => {
  nock("https://docs.test")
    .post("/api/answer", (body) => {
      assert.equal(body, { question: "q" });
      return true;
    })
    .reply(200, { answer: "a", sources: [] });
  assert.is(await askDocsGPT("q", { url: "https://docs.test" }), "a");
});

test("DocsGPT errors reject so the caller can fall back", async () => {
  nock("https://docs.test").post("/api/answer").reply(400, { error: "bad key" });
  try {
    await askDocsGPT("q", { url: "https://docs.test", apiKey: "k" });
    assert.unreachable("should reject");
  } catch (err) {
    assert.match(err.message, "HTTP 400: bad key");
  }
  nock("https://docs.test").post("/api/answer").reply(200, { answer: "" });
  try {
    await askDocsGPT("q", { url: "https://docs.test" });
    assert.unreachable("should reject");
  } catch (err) {
    assert.match(err.message, "no answer");
  }
});

test("sources render as links when they are URLs", () => {
  assert.is(renderSources([]), "");
  assert.is(
    renderSources([{ title: "a.md", source: "local" }, { title: "b", source: "https://x/b" }]),
    "\n\nSources:\n- a.md\n- [b](https://x/b)"
  );
});

test.run();
