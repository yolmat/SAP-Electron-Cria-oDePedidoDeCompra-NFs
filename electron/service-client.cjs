const {
  registerSecrets,
  redactText,
  redactData,
  safeMessage,
} = require("./redact.cjs");
const https = require("node:https");

class SapError extends Error {
  constructor(message, status, uncertain = false) {
    super(redactText(message));
    this.status = status;
    this.uncertain = uncertain;
  }
}
function createServiceClient(config, transport, operations) {
  registerSecrets({
    SAP_PASSWORD: config.password,
    SAP_USERNAME: config.username,
    SAP_COMPANY_DB: config.companyDb,
  });
  const cookies = new Map();
  let expires = 0;
  let loginPending;
  const base = new URL(config.baseUrl.replace(/\/?$/, "/"));
  if (base.protocol !== "https:")
    throw new Error("SAP_BASE_URL deve usar HTTPS.");
  async function request(route, method = "POST", body) {
    if (transport) return transport(route, method, body);
    const url = new URL(route, base);
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname))
      throw new SapError("Link de paginação fora do Service Layer.", 0);
    return new Promise((resolve, reject) => {
      const content = body === undefined ? undefined : JSON.stringify(body);
      const req = https.request(
        url,
        {
          method,
          rejectUnauthorized: config.rejectUnauthorized !== false,
          headers: {
            Accept: "application/json",
            ...(content
              ? {
                  "Content-Type": "application/json",
                  "Content-Length": Buffer.byteLength(content),
                }
              : {}),
            ...(cookies.size
              ? {
                  Cookie: Array.from(cookies, ([k, v]) => `${k}=${v}`).join(
                    "; ",
                  ),
                }
              : {}),
          },
        },
        (res) => {
          const set = res.headers["set-cookie"];
          for (const cookie of set || []) {
            const pair = cookie.split(";", 1)[0];
            const i = pair.indexOf("=");
            if (i > 0) cookies.set(pair.slice(0, i), pair.slice(i + 1));
          }
          let raw = "";
          res.setEncoding("utf8");
          res.on("data", (chunk) => {
            raw += chunk;
            if (raw.length > 10 * 1024 * 1024)
              res.destroy(new Error("Resposta SAP excede o limite."));
          });
          res.on("error", (e) =>
            reject(
              new SapError(
                e.message,
                0,
                method === "POST" && ["PurchaseOrders","PurchaseInvoices"].includes(route),
              ),
            ),
          );
          res.on("aborted", () =>
            reject(
              new SapError(
                "Resposta SAP interrompida.",
                0,
                method === "POST" && ["PurchaseOrders","PurchaseInvoices"].includes(route),
              ),
            ),
          );
          res.on("end", () => {
            let data;
            try {
              data = raw ? JSON.parse(raw) : null;
            } catch {
              data = null;
            }
            if (res.statusCode < 200 || res.statusCode >= 300) {
              const msg = data?.error?.message;
              const detail = typeof msg === "string" ? msg : msg?.value;
              const code = data?.error?.code;
              const uncertain =
                ["PurchaseOrders","PurchaseInvoices"].includes(route) &&
                (res.statusCode >= 500 || res.statusCode === 408);
              return reject(
                new SapError(
                  `${code != null ? `[${code}] ` : ""}${detail || `Service Layer retornou HTTP ${res.statusCode}`}`,
                  res.statusCode,
                  uncertain,
                ),
              );
            }
            if (raw && data === null)
              return reject(
                new SapError(
                  "Resposta inválida do Service Layer.",
                  res.statusCode,
                  ["PurchaseOrders","PurchaseInvoices"].includes(route),
                ),
              );
            resolve(data);
          });
        },
      );
      req.setTimeout(config.timeoutMs || 180000, () =>
        req.destroy(new Error("Tempo limite da requisição excedido.")),
      );
      req.on("error", (e) =>
        reject(new SapError(e.message, 0, ["PurchaseOrders","PurchaseInvoices"].includes(route))),
      );
      req.end(content);
    });
  }
  async function login() {
    const result = await request("Login", "POST", {
      CompanyDB: config.companyDb,
      Password: config.password,
      UserName: config.username,
    });
    if (!result?.SessionId)
      throw new Error("Login sem SessionId. Verifique o Service Layer.");
    if (!cookies.has("B1SESSION")) cookies.set("B1SESSION", result.SessionId);
    if (result.SessionId.length >= 8)
      registerSecrets({ SESSION_TOKEN: result.SessionId });
    expires =
      Date.now() +
      Math.max(1, Math.min(25, Number(result.SessionTimeout || 30) - 1)) *
        60000;
    return { connected: true };
  }
  async function logout() {
    try {
      await request("Logout");
    } finally {
      cookies.clear();
      expires = 0;
    }
  }
  async function ping() {
    await login();
    await logout();
    return { connected: true };
  }

  async function ensureSession() {
    if (Date.now() < expires) return;
    if (!loginPending)
      loginPending = login().finally(() => {
        loginPending = null;
      });
    await loginPending;
  }
  async function get(route) {
    await ensureSession();
    try {
      return await request(route, "GET");
    } catch (e) {
      if (e.status !== 401) throw e;
      expires = 0;
      await ensureSession();
      return request(route, "GET");
    }
  }
  async function collection(route) {
    const values = [];
    const seen = new Set();
    while (route) {
      if (seen.has(route) || seen.size >= 1000)
        throw new Error("Paginação SAP inválida ou excessiva.");
      seen.add(route);
      const data = await get(route);
      if (!Array.isArray(data?.value))
        throw new Error("Coleção inválida retornada pelo SAP.");
      values.push(...data.value);
      route = data["odata.nextLink"] || data["@odata.nextLink"];
      if (route) {
        const url = new URL(route, base);
        if (
          url.origin !== base.origin ||
          !url.pathname.startsWith(base.pathname)
        )
          throw new Error("Paginação fora do Service Layer.");
        route = url.href;
      }
    }
    return values;
  }
  const protect=fn=>async(...args)=>{try{return redactData(await fn(...args));}catch(error){if(error instanceof Error)error.message=safeMessage(error);throw error;}};
  return Object.fromEntries(Object.entries({login,logout,ping,...operations({collection,request,ensureSession})}).map(([name,fn])=>[name,protect(fn)]));
}
module.exports={createServiceClient,SapError};
