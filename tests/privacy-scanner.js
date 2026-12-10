"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

/** @typedef {{filePath: string, line: number, ruleId: string, sample: string}} PrivacyFinding */
/** @typedef {{id: string, pattern: RegExp, allow?: (match: string) => boolean}} PrivacyRule */

const SYNTHETIC_EMAIL_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "empresa.com.br",
  "localhost",
  "invalid",
]);

const SYNTHETIC_CPFS = new Set(["123.456.789-00", "123.456.789-01"]);
const BINARY_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".ico",
  ".pdf",
  ".woff",
  ".woff2",
]);

const SENSITIVE_FILE_PATTERNS = [
  /(?:^|\/)\.env(?:\..+)?$/i,
  /(?:^|\/)id_(?:rsa|dsa|ecdsa|ed25519)$/i,
  /(?:^|\/)credentials\.json$/i,
  /\.(?:pem|key|p12|pfx)$/i,
];

/** @type {PrivacyRule[]} */
const CONTENT_RULES = [
  {
    id: "private-key",
    pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g,
  },
  {
    id: "provider-token",
    pattern:
      /\b(?:(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|(?:AKIA|ASIA)[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|xox[baprs]-[0-9A-Za-z-]{10,}|sk-(?:live|test|proj|ant-api)[A-Za-z0-9_-]{16,})\b/g,
  },
  {
    id: "hardcoded-secret",
    pattern:
      /\b(?:api[_-]?key|secret[_-]?key|access[_-]?token|auth[_-]?token|private[_-]?key|password|passwd|senha)\s*[:=]\s*["'][^"'\s]{8,}["']/gi,
  },
  {
    id: "local-user-path",
    pattern:
      /(?:(?:^|[\s"'`(])\/(?:home|Users)\/[A-Za-z0-9._-]+\/|[A-Za-z]:\\Users\\[A-Za-z0-9._-]+\\)/g,
    allow: (match) => /[<](?:user|usuario)[>]/i.test(match),
  },
  {
    id: "personal-email",
    pattern: /\b[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g,
    allow: (match) =>
      SYNTHETIC_EMAIL_DOMAINS.has(match.split("@")[1].toLowerCase()),
  },
  {
    id: "formatted-cpf",
    pattern: /\b(\d{3})\.(\d{3})\.(\d{3})-(\d{2})\b/g,
    allow: (match) =>
      SYNTHETIC_CPFS.has(match) || /^(\d)\1{10}$/.test(match.replace(/\D/g, "")),
  },
  {
    id: "private-ipv4",
    pattern:
      /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/g,
  },
];

/** Verifica se o caminho corresponde a um arquivo sensível que não deve ir ao repositório.
 * Exemplo: isSensitiveFilePath(".env.local") retorna true.
 * @param {string} relativePath @returns {boolean} */
function isSensitiveFilePath(relativePath) {
  const normalized = relativePath.replaceAll("\\", "/");
  if (/(?:^|\/)\.env\.example$/i.test(normalized)) return false;
  return SENSITIVE_FILE_PATTERNS.some((pattern) => pattern.test(normalized));
}

/** Inspeciona o conteúdo de um arquivo em busca de segredos, PII ou caminhos locais.
 * Exemplo: scanTextForPrivateInfo("app.js", "const k = 'ok';") retorna [].
 * @param {string} filePath @param {string} content @returns {PrivacyFinding[]} */
function scanTextForPrivateInfo(filePath, content) {
  const findings = [];
  const lines = content.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    collectLineFindings(filePath, index + 1, lines[index], findings);
  }
  return findings;
}

/** @param {string} filePath @param {number} line @param {string} text @param {PrivacyFinding[]} findings @returns {void} */
function collectLineFindings(filePath, line, text, findings) {
  for (const rule of CONTENT_RULES) {
    for (const match of text.matchAll(rule.pattern)) {
      const value = match[0].trim();
      if (rule.allow?.(value)) continue;
      findings.push({ filePath, line, ruleId: rule.id, sample: value });
    }
  }
}

/** Executa a varredura de privacidade sobre uma lista de arquivos com leitura injetada.
 * Exemplo: scanRepositoryFiles(["README.md"], (p) => fs.readFileSync(p, "utf8")).
 * @param {string[]} files @param {(relativePath: string) => string} readFile @returns {PrivacyFinding[]} */
function scanRepositoryFiles(files, readFile) {
  const findings = [];
  for (const filePath of files) {
    if (isSensitiveFilePath(filePath)) {
      findings.push({ filePath, line: 0, ruleId: "sensitive-file", sample: filePath });
      continue;
    }
    if (BINARY_EXTENSIONS.has(path.extname(filePath).toLowerCase())) continue;
    findings.push(...scanTextForPrivateInfo(filePath, readFile(filePath)));
  }
  return findings;
}

/** Lista arquivos rastreados e não ignorados do repositório para varredura.
 * Exemplo: listRepositoryFiles(process.cwd()).
 * @param {string} rootDir @returns {string[]} */
function listRepositoryFiles(rootDir) {
  const raw = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    { cwd: rootDir, encoding: "utf8" },
  );
  return raw
    .split("\0")
    .filter((entry) => entry && !entry.includes(":Zone.Identifier"))
    .filter((entry) => fs.existsSync(path.join(rootDir, entry)));
}

module.exports = {
  isSensitiveFilePath,
  scanTextForPrivateInfo,
  scanRepositoryFiles,
  listRepositoryFiles,
};
