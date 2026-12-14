// Optional DocsGPT backend (https://github.com/arc53/DocsGPT) for /chatrepo
// questions. When DOCSGPT_API_URL is set (the base URL of a DocsGPT instance,
// e.g. http://localhost:7091 or https://gptcloud.arc53.com), questions go to
// its non-streaming POST /api/answer endpoint, which retrieves from the
// documents indexed there. DOCSGPT_API_KEY, when set, is sent as the agent
// `api_key`, which selects that agent's sources, prompt and model.

const http = require("http");
const https = require("https");

const TIMEOUT_MS = 60000;
const MAX_SOURCES = 5;

function docsgptConfig(env = process.env) {
  const url = (env.DOCSGPT_API_URL || "").trim();
  if (!url) return null;
  return { url: url.replace(/\/+$/, ""), apiKey: (env.DOCSGPT_API_KEY || "").trim() || undefined };
}

function postJson(url, payload) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const client = target.protocol === "http:" ? http : https;
    const body = JSON.stringify(payload);
    const req = client.request(
      target,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) },
        timeout: TIMEOUT_MS,
      },
      (res) => {
        let data = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          let json;
          try {
            json = JSON.parse(data);
          } catch (e) {
            return reject(new Error(`DocsGPT returned HTTP ${res.statusCode} with a non-JSON body`));
          }
          if (res.statusCode !== 200) {
            return reject(new Error(`DocsGPT returned HTTP ${res.statusCode}: ${json.error || "no error message"}`));
          }
          resolve(json);
        });
      }
    );
    req.on("timeout", () => req.destroy(new Error("DocsGPT request timed out")));
    req.on("error", reject);
    req.end(body);
  });
}

function renderSources(sources) {
  if (!Array.isArray(sources) || sources.length === 0) return "";
  const lines = sources.slice(0, MAX_SOURCES).map((s) => {
    const title = (s && (s.title || s.source)) || "source";
    const link = s && typeof s.source === "string" && /^https?:\/\//.test(s.source) ? s.source : null;
    return link ? `- [${title}](${link})` : `- ${title}`;
  });
  return `\n\nSources:\n${lines.join("\n")}`;
}

async function askDocsGPT(question, cfg, trace) {
  question = question.trim();
  const payload = { question };
  if (cfg.apiKey) payload.api_key = cfg.apiKey;
  const url = `${cfg.url}/api/answer`;
  if (trace) trace.add("DocsGPT request", { url, question });
  const res = await postJson(url, payload);
  if (trace) trace.add("DocsGPT response", { answer: res.answer, sources: res.sources });
  if (typeof res.answer !== "string" || !res.answer.trim()) {
    throw new Error("DocsGPT returned no answer");
  }
  return res.answer + renderSources(res.sources);
}

module.exports = { docsgptConfig, askDocsGPT, renderSources };
