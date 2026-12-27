import { test, expect, type Page, type Route } from "@playwright/test";

const cnpj = "12345678000195";
const company = "Empresa Fictícia de Testes Ltda";

class FakeSite {
  /** Mantém a navegação offline. Exemplo de uso com FakeSite.respond(route). */
  static async respond(route: Route): Promise<void> {
    const url = new URL(route.request().url());
    if (url.href === "https://api.opencnpj.org/" + cnpj) {
      return route.fulfill({ json: { razao_social: company, QSA: [] } });
    }
    const asset =
      /^\/(index\.html|calculadora\.html|css\/[\w-]+\.css|js\/(sources\/)?[\w-]+\.js)$/;
    if (url.origin !== "https://example.com" || !asset.test(url.pathname)) {
      return route.abort();
    }
    await route.fulfill({ path: url.pathname.slice(1) });
  }
}

async function captureStage(page: Page, stage: string): Promise<void> {
  if (process.env.SKIP_STAGE_SCREENSHOTS === "1") return;
  await page.screenshot({
    path: `output/playwright/${test.info().project.name}-${stage}.png`,
    fullPage: true,
    animations: "disabled",
  });
}

test.beforeEach(async ({ page }) => {
  await page.route("**/*", FakeSite.respond);
  await page.goto("/index.html");
  await expect(page.locator("#inputTitle")).toBeVisible();
  await checkLayout(page);
});

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([]);
});

function layoutIssues(): string[] {
  const width = document.documentElement.clientWidth;
  const issues = document.documentElement.scrollWidth > width ? ["página"] : [];
  const controls = document.querySelectorAll<HTMLElement>(
    "button, input, select, textarea, .site-nav a, .repo-link, h2, output",
  );
  const seen: DOMRect[] = [];
  for (const control of controls) {
    // As tabelas têm rolagem horizontal própria.
    if (!control.checkVisibility() || control.closest(".table-shell")) continue;
    const box = control.getBoundingClientRect();
    const { left, right, top, bottom } = box;
    const overlap = seen.some(
      (r) =>
        left < r.right - 1 &&
        right > r.left + 1 &&
        top < r.bottom - 1 &&
        bottom > r.top + 1,
    );
    seen.push(box);
    const clipped =
      control.matches("button, a") &&
      control.scrollWidth > control.clientWidth + 1;
    if (left < -1 || right > width + 1 || clipped || overlap)
      issues.push(control.id || control.outerHTML.slice(0, 80));
  }
  return issues;
}

async function checkLayout(page: Page): Promise<void> {
  const problems = await page.evaluate(layoutIssues);
  expect(problems, "Conteúdo cortado, sobreposto ou fora da tela").toEqual([]);
  await expect(page.locator(".repo-link")).toBeVisible();
  await expect(page.locator("#themeToggle")).toBeVisible();
  await page.locator(".repo-link").click({ trial: true });
}

test("revisa e organiza a entrada e ativa análise profunda", async ({
  page,
}) => {
  const editor = page.locator("#cnpjs");
  await captureStage(page, "consulta-inicial");
  await editor.fill(cnpj + ";invalido");
  await expect(page.locator("#inputProblems")).toContainText("Revise 1");
  await page.locator("#organizeInput").click();
  await expect(editor).toHaveValue("12.345.678/0001-95\ninvalido");
  await page.locator("#deepAnalysis").check();
});

test("recolhe, reabre, limpa e carrega exemplos", async ({ page }) => {
  const editor = page.locator("#cnpjs");
  await editor.fill("invalido");
  await page.locator("#inputToggle").click();
  await expect(editor).toBeHidden();
  await page.locator("#inputToggle").click();
  await expect(editor).toBeVisible();
  await page.locator("#clearInput").click();
  await expect(editor).toHaveValue("");
  await expect(page.locator("#inputProblems")).toBeEmpty();
  await page.locator("#loadSamples").click();
  await expect(editor).not.toHaveValue("");
  await checkLayout(page);
});

test("consulta, abre os detalhes e exporta empresas", async ({ page }) => {
  await page.locator("#cnpjs").fill(cnpj);
  await captureStage(page, "consulta-preenchida");
  await page.locator("#run").click();
  await expect(page.locator(".company-row")).toContainText(company);
  await page.getByRole("button", { name: "Ver dados da empresa" }).click();
  await expect(page.locator(".company-details-panel")).toBeVisible();
  await page.locator("#partnersToggle").click();
  await expect(page.locator("#partnersBody")).toBeVisible();
  await checkLayout(page);
  await captureStage(page, "consulta-resultado");
  const download = page.waitForEvent("download");
  await page.locator("#downloadCompanies").click();
  expect((await download).suggestedFilename()).toBe("empresas.csv");
});

async function openCalculator(page: Page): Promise<void> {
  await page.locator("#themeToggle").click();
  await page.locator(".site-nav").getByText("Calculadora fiscal").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator("#fiscalState").selectOption("RJ");
  await page.locator("#fiscalBase").selectOption("ufir-rj");
  await page.locator("#fiscalYear").selectOption("2025");
}

test("preserva o tema e valida a conversão fiscal", async ({ page }) => {
  await openCalculator(page);
  const amount = page.locator("#fiscalAmount");
  const submit = page.getByRole("button", { name: "Calcular conversão" });
  await amount.fill("1,2,3");
  await submit.click();
  await expect(page.locator("#fiscalError")).toContainText("inválido");
  await expect(page.locator("#copyCalculation")).toBeDisabled();
  await checkLayout(page);
  await amount.fill("100,00");
  await submit.click();
  await expect(page.locator("#fiscalResult")).toHaveText("R$ 475,08");
  await expect(page.locator("#fiscalResult")).toBeVisible();
  await expect(page.locator("#copyCalculation")).toBeEnabled();
  await checkLayout(page);
  await captureStage(page, "calculadora");
});
