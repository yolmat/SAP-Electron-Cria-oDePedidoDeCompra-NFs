export const escape = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const issues = (r) =>
  ["error", "invalid", "uncertain"].includes(r.status);
export const pending = (r) =>
  ["pending", "lookup", "sending"].includes(r.status);
export function summary(rows) {
  return {
    total: rows.length,
    success: rows.filter((r) => r.status === "success").length,
    pending: rows.filter(pending).length,
    error: rows.filter(issues).length,
  };
}
export function metricsHtml(s, kind = "orders") {
  return [
    ["file", "Linhas importadas", s.total, "documentos", ""],
    ["check", kind === "invoices" ? "Notas criadas" : "Pedidos criados", s.success, "no SAP", "success"],
    ["clock", "Sem envio", s.pending, "documentos", "pending"],
    ["alert", "Com pendência", s.error, "para conferir", "error"],
  ]
    .map(
      ([icon, label, count, unit, cls]) =>
        `<div class="metric ${cls}"><div class="metric-label"><svg><use href="#i-${icon}"/></svg>${label}</div><div class="metric-number"><strong>${count.toLocaleString("pt-BR")}</strong><span>${unit}</span></div></div>`,
    )
    .join("");
}
const labels = {
  pending: "Sem envio",
  lookup: "Consultando filial e usuário",
  sending: "Enviando",
  success: "Pedido criado",
  error: "Não criado",
  invalid: "Dados inválidos",
  uncertain: "Conferir no SAP",
};
export function rowHtml(row, kind = "orders") {
  const invoice = kind === "invoices";
  const number = invoice ? row.invoiceDocNum : row.orderDocNum;
  const entry = invoice ? row.invoiceDocEntry : row.orderDocEntry;
  const values = [...row.display, ...(row.extra || [])]
    .map((v) => `<td title="${escape(v)}">${escape(v) || "—"}</td>`)
    .join("");
  const reference = entry
    ? `<span class="status-detail">${invoice ? "Nota" : "Pedido"} <span class="order-number">${escape(number ?? "—")}</span> · DocEntry ${escape(entry)}</span>`
    : "";
  return `<tr><td class="status-cell"><span class="status ${row.status}">${invoice && row.status === "success" ? "Nota criada" : invoice && row.status === "lookup" ? "Consultando pedido" : invoice && row.status === "error" ? "Não criada" : labels[row.status] || "Conferir"}</span>${issues(row) ? `<span class="status-detail">${escape(row.message)}</span>` : reference}</td>${values}</tr>`;
}
