"use strict";

// Test runner da API registrada atualmente em src/routes/router.ts.
// Requer Node.js 18+ (usa fetch nativo). Não requer dependências adicionais.
//
// Uso:
//   $env:API_BASE_URL = "http://localhost:3000/api"
//   $env:TEST_EMAIL = "cliente@exemplo.com"
//   $env:TEST_PASSWORD = "senha"
//   node Tester/Tester.js
//
// O modo padrão só faz leituras e validações com payload inválido.
// Para criar e remover um item temporário do carrinho e um endereço:
//   $env:TEST_PRODUCT_ID = "1"
//   node Tester/Tester.js --mutate
// Use uma instância e uma conta de teste. O modo --mutate grava dados durante
// o teste e tenta removê-los ao final.

const API_BASE_URL = (process.env.API_BASE_URL || "http://localhost:3000/api").replace(/\/+$/, "");
const TIMEOUT_MS = Number(process.env.TEST_TIMEOUT_MS || 4000);
const args = new Set(process.argv.slice(2));
const allowMutations = args.has("--mutate");
const runSecurityProbe = args.has("--security-probe");

let passed = 0;
let failed = 0;
let skipped = 0;

function logResult(kind, name, detail = "") {
  const label = kind === "PASS" ? "PASS" : kind === "FAIL" ? "FAIL" : "SKIP";
  console.log(`[${label}] ${name}${detail ? ` — ${detail}` : ""}`);
  if (kind === "PASS") passed += 1;
  else if (kind === "FAIL") failed += 1;
  else skipped += 1;
}

async function request(method, path, options = {}) {
  const headers = { Accept: "application/json", ...(options.headers || {}) };
  const init = {
    method,
    headers,
    signal: AbortSignal.timeout(options.timeoutMs || TIMEOUT_MS),
  };

  // O middleware atual lê o primeiro trecho de Authorization como token;
  // por isso este runner envia o JWT sem o prefixo "Bearer ".
  if (options.token) headers.Authorization = options.token;
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(options.body);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, init);
  const raw = await response.text();
  let body = raw;
  try {
    body = raw ? JSON.parse(raw) : null;
  } catch {
    // Mantém texto puro para respostas que não são JSON.
  }
  return { status: response.status, body };
}

async function check(name, method, path, expectedStatus, options = {}) {
  try {
    const result = await request(method, path, options);
    const expected = Array.isArray(expectedStatus) ? expectedStatus : [expectedStatus];
    if (expected.includes(result.status)) {
      logResult("PASS", name, `HTTP ${result.status}`);
      return result;
    }
    logResult("FAIL", name, `esperado HTTP ${expected.join(" ou ")}, recebido HTTP ${result.status}`);
    return result;
  } catch (error) {
    const detail = error && error.name === "TimeoutError"
      ? `sem resposta em ${options.timeoutMs || TIMEOUT_MS} ms`
      : error instanceof Error ? error.message : String(error);
    logResult("FAIL", name, detail);
    return null;
  }
}

function skip(name, reason) {
  logResult("SKIP", name, reason);
}

function bodyAt(result, ...keys) {
  let value = result && result.body;
  for (const key of keys) value = value && value[key];
  return value;
}

async function runUnauthenticatedChecks() {
  await check("Login sem credenciais", "POST", "/login", 422, { body: {} });
  await check("Cadastro sem dados", "POST", "/usuario", 400, { body: {} });

  const protectedRoutes = [
    ["Carrinho: inserir item sem token", "POST", "/clientes/0/carrinho/itens", { id_produto: 0, quantidade: 0 }],
    ["Carrinho: listar itens sem token", "GET", "/clientes/0/carrinho/itens"],
    ["Carrinho: atualizar item sem token", "PATCH", "/clientes/0/carrinho/itens/0", { quantidade: 0 }],
    ["Carrinho: remover item sem token", "DELETE", "/clientes/0/carrinho/itens/0"],
    ["Compras: listar sem token", "GET", "/clientes/0/compras"],
    ["Compra: consultar sem token", "GET", "/clientes/0/compras/0"],
    ["Itens da compra: consultar sem token", "GET", "/clientes/0/compras/0/itens"],
    ["Compra: cancelar sem token", "PATCH", "/clientes/0/compras/0/cancelamento"],
    ["Compra: alterar status sem token", "PATCH", "/clientes/0/compras/0/status"],
    ["Usuário: consultar sem token", "GET", "/usuario"],
    ["Usuário: atualizar sem token", "PUT", "/usuario", {}],
    ["Usuário: imagem sem token", "PATCH", "/usuario/imagem", {}],
    ["Endereço: cadastrar sem token", "POST", "/clientes/0/enderecos", {}],
    ["Endereço: listar sem token", "GET", "/clientes/0/enderecos"],
    ["Endereço: consultar sem token", "GET", "/clientes/0/enderecos/0"],
    ["Endereço: atualizar sem token", "PUT", "/clientes/0/enderecos/0", {}],
    ["Endereço: excluir sem token", "DELETE", "/clientes/0/enderecos/0"],
    ["Logout sem token", "POST", "/logout", { email: "" }],
  ];

  for (const [name, method, path, body] of protectedRoutes) {
    const options = body === undefined ? {} : { body };
    await check(name, method, path, 401, options);
  }
}

async function runOwnerIdChecks(token, clientId) {
  const alternative = Number(process.env.TEST_OTHER_CLIENT_ID);
  const otherId = Number.isInteger(alternative) && alternative > 0 && alternative !== clientId
    ? alternative
    : clientId === 2147483647 ? 2147483646 : 2147483647;
  const other = String(otherId);

  const guardedRoutes = [
    ["Carrinho: inserir com ID de outro cliente", "POST", `/clientes/${other}/carrinho/itens`, { id_produto: 0, quantidade: 0 }],
    ["Carrinho: listar com ID de outro cliente", "GET", `/clientes/${other}/carrinho/itens`],
    ["Carrinho: atualizar com ID de outro cliente", "PATCH", `/clientes/${other}/carrinho/itens/0`, { quantidade: 0 }],
    ["Carrinho: remover com ID de outro cliente", "DELETE", `/clientes/${other}/carrinho/itens/0`],
    ["Compras: listar com ID de outro cliente", "GET", `/clientes/${other}/compras`],
    ["Compra: consultar com ID de outro cliente", "GET", `/clientes/${other}/compras/0`],
    ["Itens da compra: consultar com ID de outro cliente", "GET", `/clientes/${other}/compras/0/itens`],
    ["Cancelamento: URL de outro cliente", "PATCH", `/clientes/${other}/compras/0/cancelamento`],
  ];

  for (const [name, method, path, body] of guardedRoutes) {
    await check(name, method, path, 403, { token, ...(body === undefined ? {} : { body }) });
  }

  if (runSecurityProbe) {
    await check(
      "Endereço: bloquear listagem de outro cliente",
      "GET",
      `/clientes/${other}/enderecos`,
      403,
      { token }
    );
  } else {
    skip("Sonda de ID de outro cliente nas rotas de endereço", "use --security-probe para fazer uma consulta somente leitura");
  }
}

async function runAuthenticatedChecks(token, clientId) {
  const client = String(clientId);

  await check("Usuário: consultar perfil", "GET", "/usuario", 200, { token });
  await check("Carrinho: listar itens", "GET", `/clientes/${client}/carrinho/itens`, 200, { token });
  await check("Compras: listar histórico", "GET", `/clientes/${client}/compras`, 200, { token });
  await check("Endereços: listar do cliente", "GET", `/clientes/${client}/enderecos`, 200, { token });

  await check("Carrinho: rejeitar produto inválido", "POST", `/clientes/${client}/carrinho/itens`, 400, {
    token,
    body: { id_produto: 0, quantidade: 1 },
  });
  await check("Carrinho: rejeitar quantidade inválida", "POST", `/clientes/${client}/carrinho/itens`, 400, {
    token,
    body: { id_produto: 1, quantidade: 0 },
  });
  await check("Carrinho: rejeitar ID de item inválido", "PATCH", `/clientes/${client}/carrinho/itens/0`, 400, {
    token,
    body: { quantidade: 1 },
  });
  await check("Carrinho: rejeitar remoção com ID inválido", "DELETE", `/clientes/${client}/carrinho/itens/0`, 400, { token });

  await check("Compra: rejeitar ID inválido", "GET", `/clientes/${client}/compras/0`, 400, { token });
  await check("Itens da compra: rejeitar ID inválido", "GET", `/clientes/${client}/compras/0/itens`, 400, { token });
  await check("Cancelamento: rejeitar ID inválido sem alterar compra", "PATCH", `/clientes/${client}/compras/0/cancelamento`, 400, { token });
  await check("Status: rejeitar ID inválido sem alterar compra", "PATCH", `/clientes/${client}/compras/0/status`, 400, { token });

  const address = String(process.env.TEST_ADDRESS_ID || "0");
  await check("Endereço: consultar ID de teste", "GET", `/clientes/${client}/enderecos/${address}`, address === "0" ? 400 : 200, { token });
  await check("Endereço: rejeitar atualização com ID inválido", "PUT", `/clientes/${client}/enderecos/0`, 400, {
    token,
    body: {},
  });
  await check("Endereço: rejeitar remoção com ID inválido", "DELETE", `/clientes/${client}/enderecos/0`, 400, { token });

  // Estas rotas existem, mas seus controllers atuais não enviam resposta.
  await check("Usuário: PUT responde", "PUT", "/usuario", 200, {
    token,
    body: {},
    timeoutMs: Math.min(TIMEOUT_MS, 2500),
  });
  await check("Imagem do usuário: PATCH responde", "PATCH", "/usuario/imagem", 200, {
    token,
    body: {},
    timeoutMs: Math.min(TIMEOUT_MS, 2500),
  });

  const purchaseId = Number(process.env.TEST_PURCHASE_ID);
  if (Number.isInteger(purchaseId) && purchaseId > 0) {
    await check("Compra: consultar compra de teste", "GET", `/clientes/${client}/compras/${purchaseId}`, 200, { token });
    await check("Itens da compra: consultar compra de teste", "GET", `/clientes/${client}/compras/${purchaseId}/itens`, 200, { token });
  } else {
    skip("Consulta de compra e itens existentes", "defina TEST_PURCHASE_ID para usar uma compra da conta de teste");
  }

  if (allowMutations) {
    await runCartMutationWorkflow(token, client);
    await runAddressMutationWorkflow(token, client);
  } else {
    skip("Fluxo de escrita do carrinho", "use --mutate com TEST_PRODUCT_ID em uma base de teste");
    skip("CRUD de endereço", "use --mutate em uma base de teste; cria e tenta remover um endereço temporário");
  }
}

async function runCartMutationWorkflow(token, client) {
  const productId = Number(process.env.TEST_PRODUCT_ID);
  if (!Number.isInteger(productId) || productId <= 0) {
    skip("Fluxo de escrita do carrinho", "TEST_PRODUCT_ID não foi definido");
    return;
  }

  let itemId;
  const created = await check("Carrinho: adicionar item temporário", "POST", `/clientes/${client}/carrinho/itens`, 201, {
    token,
    body: { id_produto: productId, quantidade: 1 },
  });
  itemId = Number(bodyAt(created, "id_item"));
  if (!Number.isInteger(itemId) || itemId <= 0) {
    if (created && created.status === 201) {
      logResult("FAIL", "Carrinho: resposta de criação contém id_item", "não foi possível identificar item para limpeza");
    }
    return;
  }

  try {
    await check("Carrinho: atualizar item temporário", "PATCH", `/clientes/${client}/carrinho/itens/${itemId}`, 204, {
      token,
      body: { quantidade: 2 },
    });
    const list = await request("GET", `/clientes/${client}/carrinho/itens`, { token });
    const rows = Array.isArray(list.body) ? list.body : [];
    const item = rows.find((row) => Number(row.id_item) === itemId);
    if (list.status === 200 && item && Number(item.quantidade) === 2) {
      logResult("PASS", "Carrinho: quantidade atualizada aparece na listagem");
    } else {
      logResult("FAIL", "Carrinho: quantidade atualizada aparece na listagem", `HTTP ${list.status}`);
    }
  } catch (error) {
    logResult("FAIL", "Carrinho: verificar quantidade atualizada", error instanceof Error ? error.message : String(error));
  } finally {
    await check("Carrinho: remover item temporário", "DELETE", `/clientes/${client}/carrinho/itens/${itemId}`, 204, { token });
  }
}

async function runAddressMutationWorkflow(token, client) {
  const base = `/clientes/${client}/enderecos`;
  const addressData = {
    cep: "01001-000",
    cidade: "Sao Paulo",
    uf: "SP",
    bairro: "Centro",
    logradouro: "Rua de teste da API",
    numero: "9001",
  };
  const created = await check("Endereço: criar endereço temporário", "POST", base, 201, {
    token,
    body: addressData,
  });
  const addressId = Number(bodyAt(created, "id_endereco"));
  if (!Number.isInteger(addressId) || addressId <= 0) {
    if (created && created.status === 201) {
      logResult("FAIL", "Endereço: resposta de criação contém id_endereco", "não foi possível identificar endereço para limpeza");
    }
    return;
  }

  try {
    await check("Endereço: consultar endereço temporário", "GET", `${base}/${addressId}`, 200, { token });
    await check("Endereço: atualizar endereço temporário", "PUT", `${base}/${addressId}`, 204, {
      token,
      body: { ...addressData, numero: "9002" },
    });
  } finally {
    await check("Endereço: remover endereço temporário", "DELETE", `${base}/${addressId}`, 204, { token });
  }
}

async function main() {
  console.log(`Testando ${API_BASE_URL}`);
  await runUnauthenticatedChecks();

  const email = process.env.TEST_EMAIL;
  const password = process.env.TEST_PASSWORD;
  if (!email || !password) {
    skip("Testes autenticados", "defina TEST_EMAIL e TEST_PASSWORD para uma conta de teste");
  } else {
    const login = await check("Login com conta de teste", "POST", "/login", 200, {
      body: { email, senha: password },
    });
    const token = bodyAt(login, "usuario", "tokenSessao");
    const clientId = Number(bodyAt(login, "usuario", "usuario", "id_cliente"));
    if (!token || !Number.isInteger(clientId) || clientId <= 0) {
      skip("Testes autenticados", "login não retornou token e id_cliente no formato atual da API");
    } else {
      await runAuthenticatedChecks(token, clientId);
      await runOwnerIdChecks(token, clientId);
    }
  }

  skip("Logout autenticado", "não executado: a implementação atual pode invalidar a sessão do usuário de ID 1");
  skip("Finalização de compra", "a rota está comentada e não é registrada no router.ts atual");
  skip("Rotas de produto e categoria do PDF", "não estão registradas no router.ts atual");
  skip("Remover todos os itens do carrinho", "a rota não está registrada no router.ts atual");

  console.log("\nResumo");
  console.log(`PASS: ${passed} | FAIL: ${failed} | SKIP: ${skipped}`);
  if (failed > 0) process.exitCode = 1;
  else if (skipped > 0) process.exitCode = 2;
}

main().catch((error) => {
  console.error("Falha geral do tester:", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
