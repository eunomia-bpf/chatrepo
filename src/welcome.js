// Welcome comment for a new issue, with three questions suggested from the
// repository README (like ChatPDF's opening questions). Any failure (no API
// key, no README, a model error or an unusable reply) falls back to the plain
// welcome text.

const WELCOME =
  "Hello, I am CharRepo🤖️. What can I do for you?\n If you want me to answer questions about this repo, please use：/chatrepo [you question].";

// Only the start of the README is sent; it usually holds the overview.
const README_LIMIT = 3000;

const SUGGEST_PROMPT =
  "You help new users of a GitHub repository. Based on the README below, " +
  "write exactly three short questions a new user is likely to ask about this " +
  "repository and that the README can answer. Output one question per line, " +
  "with no numbering, bullets or extra text.";

function parseQuestions(text) {
  return (text || "")
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter((line) => line.length > 0)
    .slice(0, 3);
}

function renderWelcome(questions, botName) {
  if (!questions || questions.length === 0) return WELCOME;
  const lines = questions.map((q) => `- \`${botName} ${q.replace(/`/g, "'")}\``);
  return `${WELCOME}\n\nSome questions you could ask:\n${lines.join("\n")}`;
}

async function suggestQuestions({ octokit, owner, repo, openai, trace }) {
  const { data } = await octokit.repos.getReadme({ owner, repo });
  const readme = Buffer.from(data.content || "", data.encoding || "base64")
    .toString("utf-8")
    .slice(0, README_LIMIT);
  if (!readme.trim()) return [];
  const messages = [
    { role: "system", content: SUGGEST_PROMPT },
    { role: "user", content: readme },
  ];
  if (trace) trace.add("suggested questions request (gpt-3.5-turbo messages)", messages);
  const completion = await openai.createChatCompletion({
    model: "gpt-3.5-turbo",
    messages,
  });
  const reply = completion.data.choices[0].message.content;
  if (trace) trace.add("suggested questions response", reply);
  return parseQuestions(reply);
}

async function welcomeBody({ octokit, owner, repo, openai, botName, trace, log = console.log }) {
  if (!openai) return WELCOME;
  try {
    return renderWelcome(await suggestQuestions({ octokit, owner, repo, openai, trace }), botName);
  } catch (err) {
    log(`Suggested questions unavailable: ${err.message}`);
    return WELCOME;
  }
}

module.exports = { WELCOME, parseQuestions, renderWelcome, welcomeBody };
