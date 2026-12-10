(function exposeUi(root, factory) {
  const cnpjTools = typeof module === "object" && module.exports
    ? require("./cnpj.js") : root.CnpjTools;
  const officialLinks = typeof module === "object" && module.exports
    ? require("./official-links.js") : root.OfficialLinks;
  const conflictView = typeof module === "object" && module.exports
    ? require("./conflict-view.js") : root.ConflictView;
  const moduleApi = factory(cnpjTools, officialLinks, conflictView);
  if (typeof module === "object" && module.exports) module.exports = moduleApi;
  else root.ConsultaUi = moduleApi;
}(globalThis, function createUiModule(cnpjTools, officialLinks, conflictView) {
  "use strict";
  const STATUS_LABELS = {
    success: "Consultado",
    invalid_cnpj: "CNPJ inválido",
    not_found: "Não encontrado",
    all_sources_failed: "Fontes indisponíveis",
    cancelled: "Interrompido",
    processing: "Consultando"
  };
  function createElement(documentRef, tag, className, text) {
    const element = documentRef.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function displayValue(value) {
    if (value === null || value === undefined || value === "") return "Não informado";
    return String(value);
  }
  function displayBoolean(value) {
    if (value === true) return "Sim";
    if (value === false) return "Não";
    return "Não informado";
  }
  function displayDate(value) {
    if (value === null || value === undefined || value === "") return "Não informado";
    const text = String(value).trim();
    if (!text) return "Não informado";
    const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/);
    if (isoMatch) return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
    return text;
  }
  function displayMoney(value) {
    if (value === null || value === undefined) return "Não informado";
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL"
    }).format(value);
  }
  function statusClass(result) {
    if (["queued", "processing", "interrupted", "partial"].includes(result.processing?.phase)) {
      return "status-warning";
    }
    if (result.status === "success") return "status-success";
    if (result.status === "cancelled") return "status-warning";
    return "status-error";
  }
  function processingLabel(result) {
    const progress = result.processing;
    if (!progress) return { main: STATUS_LABELS[result.status] || result.status, subline: "" };
    if (progress.phase === "queued") return { main: "Consultando", subline: sourceProgressLabel(progress) };
    if (progress.phase === "processing") return { main: "Processando", subline: sourceProgressLabel(progress) };
    if (progress.phase === "interrupted") {
      return { main: "Interrompido", subline: sourceProgressLabel(progress) };
    }
    if (progress.phase === "partial") {
      return { main: "Consultado", subline: sourceProgressLabel(progress) };
    }
    if (progress.phase === "complete") {
      const main = result.status === "success" ? "Consultado" : (STATUS_LABELS[result.status] || result.status);
      return { main, subline: sourceProgressLabel(progress) };
    }
    return { main: STATUS_LABELS[result.status] || result.status, subline: sourceProgressLabel(progress) };
  }
  function sourceProgressLabel(progress) {
    if (progress.total === undefined || progress.total === null) return "";
    return `${progress.completed || 0}/${progress.total} fontes`;
  }
  function failureDetail(result) {
    if (result.status === "invalid_cnpj") return "Formato ou dígitos verificadores inválidos.";
    if (!result.attempts?.length) return "Nenhuma fonte compatível foi consultada.";
    return result.attempts.map(attempt => {
      const http = attempt.status ? `HTTP ${attempt.status}` : attempt.kind;
      return `${attempt.sourceName}: ${http}`;
    }).join("; ");
  }
  function appendDefinition(documentRef, list, label, value, paths = [], result = null) {
    const term = createElement(documentRef, "dt", "", label);
    const definition = createElement(documentRef, "dd", "", displayValue(value));
    if (result) conflictView.markDefinition(term, definition, paths, result);
    list.appendChild(term);
    list.appendChild(definition);
  }
  function activityList(record) {
    if (!record.atividadesSecundarias.length) return "Não informado";
    return record.atividadesSecundarias.map(activity => {
      return [activity.codigo, activity.descricao].filter(Boolean).join(" — ");
    }).join("; ");
  }
  function addressLine(record) {
    const address = record.endereco;
    return [address.logradouro, address.numero, address.complemento, address.bairro]
      .filter(Boolean).join(", ") || null;
  }
  function createRecordList(documentRef, record, result = null) {
    const list = createElement(documentRef, "dl", "detail-grid");
    appendDefinition(documentRef, list, "Nome fantasia", record.empresa.nomeFantasia, ["empresa.nomeFantasia"], result);
    appendDefinition(documentRef, list, "Abertura", record.empresa.dataAbertura, ["empresa.dataAbertura"], result);
    appendDefinition(documentRef, list, "Natureza", record.empresa.naturezaJuridica, ["empresa.naturezaJuridica"], result);
    appendDefinition(documentRef, list, "Porte", record.empresa.porte, ["empresa.porte"], result);
    appendDefinition(documentRef, list, "Capital", displayMoney(record.empresa.capitalSocial), ["empresa.capitalSocial"], result);
    appendDefinition(documentRef, list, "Matriz/filial", record.empresa.matrizFilial, ["empresa.matrizFilial"], result);
    appendDefinition(documentRef, list, "Endereço", addressLine(record), ["endereco.logradouro", "endereco.numero", "endereco.complemento", "endereco.bairro"], result);
    appendDefinition(documentRef, list, "CEP", record.endereco.cep, ["endereco.cep"], result);
    appendDefinition(documentRef, list, "CNAE principal", [record.atividadePrincipal.codigo, record.atividadePrincipal.descricao].filter(Boolean).join(" — "), ["atividadePrincipal.codigo", "atividadePrincipal.descricao"], result);
    appendDefinition(documentRef, list, "CNAEs secundários", activityList(record), ["atividadesSecundarias"], result);
    appendDefinition(documentRef, list, "Simples", displayBoolean(record.regime.simples), ["regime.simples"], result);
    appendDefinition(documentRef, list, "MEI", displayBoolean(record.regime.mei), ["regime.mei"], result);
    return list;
  }
  function createSourcePartnerList(documentRef, partners) {
    if (!partners.length) return createElement(documentRef, "p", "source-empty", "Nenhum sócio informado.");
    const list = createElement(documentRef, "ul", "source-partners");
    for (const partner of partners) {
      const description = [partner.nome, partner.qualificacao].filter(Boolean).join(" — ");
      list.appendChild(createElement(documentRef, "li", "", description || "Sócio sem identificação"));
    }
    return list;
  }
  function createObservationDetails(documentRef, observation, result) {
    const details = createElement(documentRef, "details", "source-observation");
    details.appendChild(createElement(documentRef, "summary", "", conflictView.sourceLabel(observation, result)));
    const list = createRecordList(documentRef, observation.record, result);
    appendDefinition(documentRef, list, "Atualização na fonte", displayDate(observation.record.atualizadoEm));
    appendDefinition(documentRef, list, "Cobertura do QSA", observation.record.cobertura?.socios);
    appendDefinition(documentRef, list, "Sócios informados", observation.record.socios.length);
    details.appendChild(list);
    details.appendChild(createSourcePartnerList(documentRef, observation.record.socios));
    return details;
  }
  function createSourceBreakdown(documentRef, result) {
    const details = createElement(documentRef, "details", "source-breakdown");
    const conflictCount = conflictView.totalConflictCount(result);
    const label = `Dados por fonte (${result.observations.length}) · ${conflictCount} divergência(s)`;
    details.appendChild(createElement(documentRef, "summary", "", label));
    if (conflictCount) details.appendChild(conflictView.createConflictSummary(documentRef, result));
    result.observations.forEach(observation => {
      details.appendChild(createObservationDetails(documentRef, observation, result));
    });
    return details;
  }
  function createDetailsPanel(documentRef, result) {
    const panel = createElement(documentRef, "div", "company-details-panel");
    const list = createRecordList(documentRef, result.record, result);
    appendDefinition(documentRef, list, "Fonte principal", result.source);
    if (result.record.atualizadoEm) {
      appendDefinition(documentRef, list, "Atualização na fonte", displayDate(result.record.atualizadoEm));
    }
    appendDefinition(documentRef, list, "Fontes consultadas", result.observations?.length || 1);
    appendDefinition(documentRef, list, "Divergências societárias", result.consolidation?.partnerSummary.divergences.length || 0);
    panel.appendChild(list);
    if (result.observations?.length) panel.appendChild(createSourceBreakdown(documentRef, result));
    return panel;
  }
  function appendCell(documentRef, row, text, className = "") {
    const cell = createElement(documentRef, "td", className, text);
    row.appendChild(cell);
    return cell;
  }
  function createReceiptAction(documentRef, cnpj) {
    const url = officialLinks.createReceiptUrl(cnpj);
    if (!url) return createElement(documentRef, "span", "", "—");
    const link = createElement(documentRef, "a", "button secondary table-action", "Receita Federal");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.title = "Emitir comprovante de inscrição e situação cadastral";
    link.setAttribute("aria-label", "Emitir comprovante na Receita Federal");
    return link;
  }
  function createAdditionalSourcesAction(documentRef, result, actions) {
    if (!result.record) return createElement(documentRef, "span", "", "—");
    const processing = ["queued", "processing"].includes(result.processing?.phase);
    const label = processing ? "Em processamento" : (result.enriching ? "Consultando..." : "Consultar outras");
    const button = createElement(documentRef, "button", "button secondary table-action consult-sources", label);
    button.type = "button";
    button.disabled = Boolean(actions.running || processing || result.enriching || result.consultationComplete);
    button.dataset.complete = String(Boolean(result.consultationComplete));
    const accessibleLabel = result.consultationComplete ? "Fontes consultadas" : label;
    button.setAttribute("aria-label", `${accessibleLabel} para ${cnpjTools.formatCnpj(result.cnpj)}`);
    button.textContent = accessibleLabel;
    button.addEventListener("click", () => actions.onConsultAdditional?.(result.cnpj));
    return button;
  }
  function companyLocation(result) {
    if (!result.record) return "—";
    const parts = [result.record.endereco.municipio, result.record.endereco.uf];
    return parts.filter(Boolean).join(" / ") || "—";
  }
  function appendPartnerCountCell(documentRef, row, result) {
    const count = result.consolidation?.partnerSummary.count ?? result.record?.socios.length;
    const divergences = result.consolidation?.partnerSummary.divergences.length || 0;
    const cell = appendCell(documentRef, row, count ?? "—", "nowrap");
    if (divergences) {
      cell.textContent = `${count} ⚠`;
      cell.title = `${divergences} fonte(s) com sócios exclusivos`;
    }
  }
  function appendStatusCell(documentRef, row, result) {
    const cell = appendCell(documentRef, row, "");
    const labels = processingLabel(result);
    const pill = createElement(documentRef, "span", `status-pill ${statusClass(result)}`, "");
    pill.setAttribute("role", "status");
    pill.setAttribute("aria-live", "polite");
    pill.setAttribute("aria-atomic", "true");
    const main = createElement(documentRef, "span", "status-main", labels.main);
    pill.appendChild(main);
    if (labels.subline) pill.appendChild(createElement(documentRef, "span", "status-subline", labels.subline));
    if (result.processing?.pendingSources?.length) {
      pill.title = `Pendentes: ${result.processing.pendingSources.join(", ")}`;
    }
    cell.appendChild(pill);
    const conflicts = conflictView.totalConflictCount(result);
    if (conflicts) {
      const warning = createElement(documentRef, "span", "conflict-count", `⚠ ${conflicts} divergência(s)`);
      warning.title = "Abra Ver dados para comparar as fontes";
      cell.appendChild(warning);
    }
  }
  function detailRowId(cnpj) {
    const safeCnpj = String(cnpj).replace(/[^0-9A-Z]/gi, "");
    return `company-details-${safeCnpj}`;
  }
  function createCompanyDetailRow(documentRef, result) {
    const row = createElement(documentRef, "tr", "company-detail-row");
    row.id = detailRowId(result.cnpj);
    row.hidden = true;
    const cell = appendCell(documentRef, row, "", "company-detail-cell");
    cell.setAttribute("colspan", "9");
    cell.appendChild(createDetailsPanel(documentRef, result));
    return row;
  }
  function resetCompanyTableScroll(documentRef) {
    const tableShell = documentRef.getElementById("companiesTable")?.parentElement;
    if (tableShell) tableShell.scrollLeft = 0;
  }
  function setDetailVisibility(documentRef, button, detailRow, expanded) {
    applyDetailState(button, detailRow, expanded);
    if (expanded) resetCompanyTableScroll(documentRef);
  }
  function applyDetailState(button, detailRow, expanded) {
    detailRow.hidden = !expanded;
    button.setAttribute("aria-expanded", String(expanded));
    button.textContent = expanded ? "Ocultar dados" : "Ver dados";
    button.setAttribute("aria-label", expanded ? "Ocultar dados da empresa" : "Ver dados da empresa");
  }
  function setRowClass(row, className, enabled) {
    const classes = new Set(String(row.className || "").split(/\s+/).filter(Boolean));
    if (enabled) classes.add(className);
    else classes.delete(className);
    row.className = [...classes].join(" ");
  }
  function setCompanyRowState(row, result) {
    const phase = result.processing?.phase;
    row.className = "company-row";
    setRowClass(row, "company-row-processing", ["queued", "processing"].includes(phase));
    setRowClass(row, "company-row-prioritized", Boolean(result.processing?.prioritized));
    row.setAttribute("aria-busy", String(["queued", "processing"].includes(phase)));
    if (result.processing?.prioritized) row.setAttribute("aria-label", "Empresa priorizada para consulta");
  }
  function createDetailsToggle(documentRef, result, detailRow, actions, companyRow) {
    if (!detailRow) {
      const label = result.processing?.phase === "queued" || result.processing?.phase === "processing"
        ? "Aguardando dados" : failureDetail(result);
      return createElement(documentRef, "span", "", label);
    }
    const button = createElement(documentRef, "button", "text-button detail-toggle", "Ver dados");
    button.type = "button";
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-controls", detailRow.id);
    button.setAttribute("aria-label", "Ver dados da empresa");
    button.addEventListener("click", () => {
      const expanded = detailRow.hidden;
      setDetailVisibility(documentRef, button, detailRow, expanded);
      setRowClass(companyRow, "company-row-expanded", expanded);
      actions.onDetailFocus?.(result.cnpj, expanded);
    });
    return button;
  }
  function appendDetailsCell(documentRef, row, result, detailRow, actions) {
    const cell = appendCell(documentRef, row, "");
    cell.appendChild(createDetailsToggle(documentRef, result, detailRow, actions, row));
  }
  function appendActionsCell(documentRef, row, result, actions) {
    const cell = appendCell(documentRef, row, "", "actions-stack");
    cell.setAttribute("aria-label", "Ações da empresa");
    cell.appendChild(createReceiptAction(documentRef, result.cnpj));
    cell.appendChild(createAdditionalSourcesAction(documentRef, result, actions));
  }
  function createCompanyRows(documentRef, result, actions) {
    const detailRow = result.record ? createCompanyDetailRow(documentRef, result) : null;
    const row = documentRef.createElement("tr");
    setCompanyRowState(row, result);
    appendCell(documentRef, row, cnpjTools.formatCnpj(result.cnpj), "nowrap");
    appendCell(documentRef, row, result.record?.empresa.razaoSocial || "—");
    appendCell(documentRef, row, result.record?.empresa.situacao || "—");
    appendCell(documentRef, row, companyLocation(result));
    appendPartnerCountCell(documentRef, row, result);
    appendCell(documentRef, row, result.source || "—", "nowrap");
    appendStatusCell(documentRef, row, result);
    appendActionsCell(documentRef, row, result, actions);
    appendDetailsCell(documentRef, row, result, detailRow, actions);
    return detailRow ? [row, detailRow] : [row];
  }
  function createPartnerRow(documentRef, result, partner) {
    const row = documentRef.createElement("tr");
    appendCell(documentRef, row, cnpjTools.formatCnpj(result.cnpj), "nowrap");
    appendCell(documentRef, row, displayValue(result.record.empresa.razaoSocial));
    appendCell(documentRef, row, displayValue(partner.nome));
    appendCell(documentRef, row, displayValue(partner.tipo));
    appendCell(documentRef, row, displayValue(partner.qualificacao));
    appendCell(documentRef, row, displayValue(partner.dataEntrada), "nowrap");
    appendCell(documentRef, row, partner.fontes?.join(", ") || result.source || "—");
    return row;
  }
  function createPartnerRows(documentRef, result) {
    if (!result.record) return [];
    return result.record.socios.map(partner => createPartnerRow(documentRef, result, partner));
  }
  function nextMappedRow(result, orderedResults, rowsByCnpj) {
    const index = orderedResults.findIndex(item => item.cnpj === result.cnpj);
    for (const candidate of orderedResults.slice(index + 1)) {
      const nextRows = rowsByCnpj.get(candidate.cnpj);
      if (nextRows?.length) return nextRows[0];
    }
    return null;
  }
  function replaceMappedRows(parent, rowsByCnpj, result, rows, orderedResults) {
    const previous = rowsByCnpj.get(result.cnpj) || [];
    const reference = previous[0] || nextMappedRow(result, orderedResults, rowsByCnpj);
    rows.forEach(row => parent.insertBefore(row, reference));
    previous.forEach(row => row.remove());
    if (rows.length) rowsByCnpj.set(result.cnpj, rows);
    else rowsByCnpj.delete(result.cnpj);
    return previous;
  }
  function preserveExpandedDetail(previousRows, nextRows, focusedToggle) {
    if (previousRows[1]?.hidden !== false || !nextRows[1]) return;
    const expandedDetails = openDetailIndexes(previousRows[1]);
    const cells = nextRows[0].children;
    const toggle = cells[cells.length - 1].children[0];
    applyDetailState(toggle, nextRows[1], true);
    setRowClass(nextRows[0], "company-row-expanded", true);
    restoreOpenDetails(nextRows[1], expandedDetails);
    const panel = nextRows[1].children[0].children[0];
    panel.className += " company-details-refresh";
    if (focusedToggle) toggle.focus?.();
  }
  function wasDetailToggleFocused(documentRef, rows) {
    const active = documentRef.activeElement;
    const toggle = rows?.[0]?.children[rows[0].children.length - 1]?.children[0];
    return Boolean(active && toggle && active === toggle);
  }
  function openDetailIndexes(detailRow) {
    if (!detailRow.querySelectorAll) return [];
    return [...detailRow.querySelectorAll("details")].flatMap((detail, index) => {
      return detail.open ? [index] : [];
    });
  }
  function restoreOpenDetails(detailRow, indexes) {
    if (!detailRow.querySelectorAll) return;
    const details = detailRow.querySelectorAll("details");
    indexes.forEach(index => { if (details[index]) details[index].open = true; });
  }
  /** Cria o adaptador da interface DOM. Exemplo: createUi(document).renderResults(results). */
  function createUi(documentRef, actions = {}) {
    const byId = id => documentRef.getElementById(id);
    const companyRowsByCnpj = new Map();
    const partnerRowsByCnpj = new Map();
    let runningState = false;
    function renderInputStats(parsed) {
      if (!parsed.entries.length) {
        byId("inputStats").textContent = "Nenhum CNPJ informado";
        return;
      }
      byId("inputStats").textContent = `${parsed.valid.length} válido(s) · ${parsed.invalid.length} inválido(s) · ${parsed.duplicateCount} duplicado(s)`;
    }
    function renderProgress(done, total, sourceProgress = null) {
      const percentage = total ? Math.round(done / total * 100) : 0;
      byId("progressText").textContent = `${done} / ${total}`;
      byId("progressBar").style.width = `${percentage}%`;
      const track = byId("progressTrack");
      track.setAttribute("aria-valuemax", String(total));
      track.setAttribute("aria-valuenow", String(done));
      byId("sourceProgress").textContent = sourceProgress?.total
        ? `Fontes: ${sourceProgress.completed}/${sourceProgress.total} concluídas` : "Fontes: —";
    }
    function renderTiming(elapsed, remaining) {
      byId("progressTiming").textContent = `Decorrido: ${elapsed} · Restante estimado: ${remaining}`;
    }
    function renderSummary(results) {
      const counts = {
        sucesso: results.filter(item => item.status === "success").length,
        fallback: results.filter(item => item.status === "success" && item.usedFallback).length,
        erros: results.filter(item => item.status !== "success"
          && !["queued", "processing"].includes(item.processing?.phase)).length,
        processando: results.filter(item => ["queued", "processing"].includes(item.processing?.phase)).length
      };
      byId("summary").replaceChildren(...Object.entries(counts).map(([label, count]) => {
        return createElement(documentRef, "span", "metric", `${label}: ${count}`);
      }));
    }
    function renderCompanies(results) {
      const tbody = documentRef.querySelector("#companiesTable tbody");
      tbody.replaceChildren();
      companyRowsByCnpj.clear();
      const rowActions = { ...actions, running: runningState };
      results.forEach(result => {
        const rows = createCompanyRows(documentRef, result, rowActions);
        rows.forEach(row => tbody.appendChild(row));
        companyRowsByCnpj.set(result.cnpj, rows);
      });
      byId("companiesEmpty").hidden = results.length > 0;
    }
    function renderPartners(results) {
      const tbody = documentRef.querySelector("#partnersTable tbody");
      tbody.replaceChildren();
      partnerRowsByCnpj.clear();
      results.forEach(result => {
        const rows = createPartnerRows(documentRef, result);
        rows.forEach(row => tbody.appendChild(row));
        if (rows.length) partnerRowsByCnpj.set(result.cnpj, rows);
      });
      updatePartnerEmptyState(results);
    }
    function updatePartnerEmptyState(results) {
      const count = [...partnerRowsByCnpj.values()].reduce((sum, rows) => sum + rows.length, 0);
      byId("partnersEmpty").hidden = count > 0;
      byId("partnersEmpty").textContent = results.some(item => item.record)
        ? "Nenhum sócio informado pelas fontes consultadas." : "Nenhum quadro societário consultado.";
    }
    function updateDownloads(results) {
      const successful = results.filter(result => result.record);
      byId("downloadCompanies").disabled = !successful.length;
      byId("downloadPartners").disabled = !successful.some(result => result.record.socios.length);
      byId("downloadAudit").disabled = !successful.some(result => result.observations?.length);
    }
    function renderResults(results) {
      renderCompanies(results);
      renderPartners(results);
      renderSummary(results);
      updateDownloads(results);
    }
    function upsertResult(result, orderedResults) {
      const companyBody = documentRef.querySelector("#companiesTable tbody");
      const companyRows = createCompanyRows(documentRef, result, { ...actions, running: runningState });
      const previousCompanyRows = companyRowsByCnpj.get(result.cnpj);
      const focusedToggle = wasDetailToggleFocused(documentRef, previousCompanyRows);
      const previous = replaceMappedRows(
        companyBody, companyRowsByCnpj, result, companyRows, orderedResults
      );
      preserveExpandedDetail(previous, companyRows, focusedToggle);
      const partnerBody = documentRef.querySelector("#partnersTable tbody");
      const partnerRows = createPartnerRows(documentRef, result);
      replaceMappedRows(partnerBody, partnerRowsByCnpj, result, partnerRows, orderedResults);
      byId("companiesEmpty").hidden = orderedResults.length > 0;
      updatePartnerEmptyState(orderedResults);
      renderSummary(orderedResults);
      updateDownloads(orderedResults);
    }
    function setRunning(running) {
      runningState = running;
      byId("run").disabled = running;
      byId("stop").disabled = !running;
      byId("cnpjs").disabled = running;
      byId("loadSamples").disabled = running;
      byId("clearInput").disabled = running;
      byId("deepAnalysis").disabled = running;
      documentRef.querySelectorAll(".consult-sources").forEach(button => {
        button.disabled = running || button.dataset.complete === "true";
      });
    }
    function setActivity(message) {
      byId("currentActivity").textContent = message;
    }
    return {
      renderInputStats, renderProgress, renderResults, renderTiming, setActivity,
      setRunning, upsertResult
    };
  }
  return { createUi };
}));
