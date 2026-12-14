// Debug trace of every model interaction.
//
// Enabled for one question by starting it with "/debug"
// ("/chatrepo /debug how do I install this?"), which appends the trace to the
// answer, or for every question by setting CHATREPO_DEBUG=1, which writes the
// trace to the server log. Known secrets are masked before anything is
// written or posted.

const DEBUG_PREFIX = "/debug";

const SECRET_ENV_VARS = [
  "GPT_KEY",
  "PRIVATE_KEY",
  "WEBHOOK_SECRET",
  "GITHUB_CLIENT_SECRET",
  "DOCSGPT_API_KEY",
];

function envDebugEnabled(env = process.env) {
  const value = (env.CHATREPO_DEBUG || "").trim().toLowerCase();
  return value !== "" && !["0", "false", "off", "no"].includes(value);
}

// Splits a leading "/debug" off a question.
function parseDebugFlag(question) {
  const trimmed = question.trim();
  if (trimmed === DEBUG_PREFIX || trimmed.startsWith(DEBUG_PREFIX + " ") ||
      trimmed.startsWith(DEBUG_PREFIX + "\n")) {
    return { debug: true, question: trimmed.slice(DEBUG_PREFIX.length).trim() };
  }
  return { debug: false, question };
}

function redact(text, env = process.env) {
  let out = text;
  for (const name of SECRET_ENV_VARS) {
    const secret = env[name];
    if (secret && secret.length >= 4) {
      out = out.split(secret).join(`[${name} redacted]`);
    }
  }
  return out.replace(/sk-[A-Za-z0-9_-]{16,}/g, "[api key redacted]");
}

function createTrace({ inComment = false, env = process.env, log = console.log } = {}) {
  const toLog = envDebugEnabled(env);
  const entries = [];
  return {
    enabled: inComment || toLog,
    inComment,
    add(label, value) {
      if (!this.enabled) return;
      const text = redact(
        typeof value === "string" ? value : JSON.stringify(value, null, 2),
        env
      );
      entries.push({ label, text });
      if (toLog) log(`[chatrepo debug] ${label}:\n${text}`);
    },
    entries() {
      return entries.slice();
    },
    // Markdown block appended to the answer when the question asked for it.
    render() {
      if (!inComment || entries.length === 0) return "";
      const parts = entries.map(
        ({ label, text }) => `**${label}**\n\n\`\`\`\`text\n${text}\n\`\`\`\``
      );
      return `\n\n<details><summary>Debug trace</summary>\n\n${parts.join("\n\n")}\n\n</details>`;
    },
  };
}

module.exports = { createTrace, parseDebugFlag, redact, envDebugEnabled };
