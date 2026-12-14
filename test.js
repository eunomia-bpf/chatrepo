const { suite } = require("uvu");
const assert = require("uvu/assert");

const nock = require("nock");
nock.disableNetConnect();

const { Probot, ProbotOctokit } = require("probot");

const app = require("./app");

/** @type {import('probot').Probot */
let probot;
const test = suite("app");
test.before.each(() => {
  probot = new Probot({
    // simple authentication as alternative to appId/privateKey
    githubToken: "test",
    // disable logs
    logLevel: "warn",
    // disable request throttling and retries
    Octokit: ProbotOctokit.defaults({
      throttle: { enabled: false },
      retry: { enabled: false },
    }),
  });
  probot.load(app);
});

const config = require("./src/config.js");
const { WELCOME } = require("./src/welcome.js");

const payload = {
  action: "opened",
  repository: { owner: { login: "probot" }, name: "example-vercel" },
  issue: { number: 1 },
};

test.after.each(() => {
  config.chatGPTKey = undefined;
  nock.cleanAll();
});

test("issues.opened without an API key posts the plain welcome", async function () {
  config.chatGPTKey = undefined;
  const mock = nock("https://api.github.com")
    .post("/repos/probot/example-vercel/issues/1/comments", (requestBody) => {
      assert.equal(requestBody, { body: WELCOME });
      return true;
    })
    .reply(201, {});

  await probot.receive({ name: "issues", id: "1", payload });

  assert.equal(mock.activeMocks(), []);
});

test("issues.opened suggests three questions from the README", async function () {
  config.chatGPTKey = "test-key";
  const readme = "# example\n\nInstall with make install.\n";
  const github = nock("https://api.github.com")
    .get("/repos/probot/example-vercel/readme")
    .reply(200, { content: Buffer.from(readme).toString("base64"), encoding: "base64" })
    .post("/repos/probot/example-vercel/issues/1/comments", (requestBody) => {
      assert.equal(
        requestBody.body,
        WELCOME +
          "\n\nSome questions you could ask:\n" +
          "- `/chatrepo How do I install it?`\n" +
          "- `/chatrepo What does it do?`\n" +
          "- `/chatrepo Which platforms are supported?`"
      );
      return true;
    })
    .reply(201, {});
  const openai = nock("https://api.openai.com")
    .post("/v1/chat/completions", (requestBody) => {
      assert.is(requestBody.messages[1].content, readme);
      return true;
    })
    .reply(200, {
      choices: [{ message: { role: "assistant",
        content: "1. How do I install it?\n2. What does it do?\n3. Which platforms are supported?\n4. extra" } }],
    });

  await probot.receive({ name: "issues", id: "1", payload });

  assert.equal(github.activeMocks(), []);
  assert.equal(openai.activeMocks(), []);
});

test("issues.opened falls back to the plain welcome on a model error", async function () {
  config.chatGPTKey = "test-key";
  const github = nock("https://api.github.com")
    .get("/repos/probot/example-vercel/readme")
    .reply(200, { content: Buffer.from("# x").toString("base64"), encoding: "base64" })
    .post("/repos/probot/example-vercel/issues/1/comments", (requestBody) => {
      assert.equal(requestBody, { body: WELCOME });
      return true;
    })
    .reply(201, {});
  nock("https://api.openai.com").post("/v1/chat/completions").reply(500, {});

  await probot.receive({ name: "issues", id: "1", payload });

  assert.equal(github.activeMocks(), []);
});

test("/chatrepo answers through DocsGPT when DOCSGPT_API_URL is set", async function () {
  process.env.DOCSGPT_API_URL = "http://docsgpt.test:7091/";
  process.env.DOCSGPT_API_KEY = "agent-key";
  const docsgpt = nock("http://docsgpt.test:7091")
    .post("/api/answer", (requestBody) => {
      assert.equal(requestBody, { question: "how do I install it?", api_key: "agent-key" });
      return true;
    })
    .reply(200, {
      conversation_id: "c1",
      answer: "Run make install.",
      sources: [{ title: "README.md", source: "https://github.com/probot/example-vercel/blob/main/README.md" }],
    });
  const github = nock("https://api.github.com")
    .post("/repos/probot/example-vercel/issues/1/comments", (requestBody) => {
      assert.equal(requestBody, {
        body: "Run make install.\n\nSources:\n- [README.md](https://github.com/probot/example-vercel/blob/main/README.md)",
      });
      return true;
    })
    .reply(201, {});

  try {
    await probot.receive({
      name: "issue_comment",
      id: "2",
      payload: {
        action: "created",
        repository: { owner: { login: "probot" }, name: "example-vercel", full_name: "probot/example-vercel" },
        issue: { number: 1 },
        comment: { body: "/chatrepo how do I install it?" },
        sender: { type: "User", login: "someone" },
      },
    });
  } finally {
    delete process.env.DOCSGPT_API_URL;
    delete process.env.DOCSGPT_API_KEY;
  }

  assert.equal(docsgpt.activeMocks(), []);
  assert.equal(github.activeMocks(), []);
});

test.run();
