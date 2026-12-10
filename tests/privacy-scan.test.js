"use strict";
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  isSensitiveFilePath,
  scanTextForPrivateInfo,
  scanRepositoryFiles,
  listRepositoryFiles,
} = require("./privacy-scanner.js");

class FakePrivacyFileSystem {
  /** @param {Record<string, string>} files */
  constructor(files) {
    this.files = files;
  }
  /** @param {string} relativePath @returns {string} */
  readFile(relativePath) {
    if (!(relativePath in this.files)) {
      throw new Error(
        `Arquivo "${relativePath}" ausente. Esperado um dos: ${Object.keys(this.files).join(", ")}.`,
      );
    }
    return this.files[relativePath];
  }
}

test("isSensitiveFilePath identifica arquivos privados e libera .env.example", () => {
  assert.equal(isSensitiveFilePath(".env"), true);
  assert.equal(isSensitiveFilePath(".env.local"), true);
  assert.equal(isSensitiveFilePath("config/cert.pem"), true);
  assert.equal(isSensitiveFilePath("keys/id_ed25519"), true);
  assert.equal(isSensitiveFilePath("credentials.json"), true);
  assert.equal(isSensitiveFilePath(".env.example"), false);
  assert.equal(isSensitiveFilePath("js/app.js"), false);
});

test("scanTextForPrivateInfo detecta segredos, caminhos locais, e-mails, CPFs e IPs privados", () => {
  const sampleLines = [
    ["-----BEGIN ", "RSA PRIVATE KEY-----"].join(""),
    `const token = "${["ghp", "_", "A1b2C3d4E5f6G7h8I9j0K1l2"].join("")}";`,
    `const ${"api_key"} = "${"supersecret123"}";`,
    `const local = "${["/ho", "me/alice/projeto/"].join("")}";`,
    `const mail = "${["joao.silva", "gmail.com"].join("@")}";`,
    `const doc = "${["234", "567", "890"].join(".")}-12";`,
    `const host = "${["192", "168", "1", "42"].join(".")}";`,
  ].join("\n");
  const ruleIds = scanTextForPrivateInfo("sample.js", sampleLines).map(
    (item) => item.ruleId,
  );
  assert.deepEqual(ruleIds, [
    "private-key",
    "provider-token",
    "hardcoded-secret",
    "local-user-path",
    "personal-email",
    "formatted-cpf",
    "private-ipv4",
  ]);
});

test("scanTextForPrivateInfo ignora placeholders sintéticos seguros", () => {
  const safeContent = [
    "const mail = 'contato@example.com';",
    "const doc = '123.456.789-00';",
    "const masked = '***.456.789-**';",
    "const repeated = '111.111.111-11';",
    "const docsPath = '/home/<user>/project/';",
  ].join("\n");
  assert.deepEqual(scanTextForPrivateInfo("safe.js", safeContent), []);
});

test("scanRepositoryFiles usa leitor injetado e sinaliza arquivo sensível sem lê-lo", () => {
  const fakeFs = new FakePrivacyFileSystem({
    "js/ok.js": "const rate = '4,9604';",
    "logo.png": ["ghp", "_", "A1b2C3d4E5f6G7h8I9j0K1l2"].join(""),
  });
  const findings = scanRepositoryFiles(
    [".env", "js/ok.js", "logo.png"],
    (filePath) => fakeFs.readFile(filePath),
  );
  assert.deepEqual(findings, [
    { filePath: ".env", line: 0, ruleId: "sensitive-file", sample: ".env" },
  ]);
});

test("repositório não contém informações privadas ou sensíveis", () => {
  const rootDir = path.resolve(__dirname, "..");
  const files = listRepositoryFiles(rootDir);
  assert.ok(files.length > 0, "Esperado ao menos um arquivo no repositório.");
  const findings = scanRepositoryFiles(files, (relativePath) =>
    fs.readFileSync(path.join(rootDir, relativePath), "utf8"),
  );
  assert.deepEqual(
    findings,
    [],
    `Informações privadas encontradas:\n${findings
      .map((item) => `- ${item.filePath}:${item.line} [${item.ruleId}]`)
      .join("\n")}`,
  );
});
