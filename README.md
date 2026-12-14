<div align="center">
  <img src="assets/logo-lopes.png" alt="Lopes" width="180">

  <h1>SAP Electron — Pedidos de Compra e Notas de Entrada</h1>
  <p>Automação de documentos de compras em lote no SAP Business One por meio do Service Layer.</p>

  <img src="https://img.shields.io/badge/Versão-1.1.1-EB194B" alt="Versão 1.1.1">
  <img src="https://img.shields.io/badge/Electron-45.5-47848F?logo=electron&logoColor=white" alt="Electron 45.5">
  <img src="https://img.shields.io/badge/Node.js-24%2B-339933?logo=nodedotjs&logoColor=white" alt="Node.js 24+">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/SAP-Business%20One-0FAAFF?logo=sap&logoColor=white" alt="SAP Business One">
  <img src="https://img.shields.io/badge/Windows-x64-0078D4" alt="Windows x64">
  <img src="https://img.shields.io/badge/Configuração-AES--256--GCM-555555" alt="Configuração cifrada">
</div>

## Visão geral

O **Lopes Pedidos de Compra SAP** é uma aplicação desktop que automatiza a criação de pedidos de compra e notas fiscais de entrada a partir de planilhas Excel. Um hub permite alternar entre dois módulos independentes, com modelos, consultas, processamento, resultados e históricos próprios.

| Módulo | Entidade SAP | Operação |
| --- | --- | --- |
| Pedidos de compra | PurchaseOrders | Criar um pedido com uma linha de item por linha da planilha |
| Notas de entrada | PurchaseInvoices | Criar uma nota vinculada à linha 0 de um pedido existente |

A importação prepara os dados mediante consultas ao SAP, sem criar documentos. O envio exige confirmação explícita da quantidade e base de destino. Não existe encadeamento automático entre os módulos: para criar notas, importe a planilha correspondente com os números dos pedidos existentes.

## Funcionalidades

- Hub com dois módulos e preservação independente dos últimos lotes.
- Importação XLSX/XLSM, download de modelos XLSX e exportação de resultados.
- Validação de campos, datas, números e estrutura das planilhas.
- Consulta de filial por sigla e responsável por e-mail no módulo de pedidos.
- Consulta de documentos-base por DocNum no módulo de notas.
- Conferência dos identificadores SAP antes do envio.
- Até cinco trabalhadores concorrentes em cada etapa.
- Indicadores, pesquisa, filtros, paginação e status individuais.
- Persistência da intenção de envio, recuperação de operações interrompidas e tratamento de resultados incertos.
- Distribuições ZIP, Portable e NSIS com configuração AES-256-GCM.

## Stack tecnológica

| Tecnologia | Versão / finalidade |
| --- | --- |
| JavaScript | CommonJS no Main/Preload e módulos ES no Renderer |
| Node.js | 24+ recomendado para desenvolvimento |
| Electron | ^45.5.0 — desktop e IPC |
| HTML5 / CSS3 | Interface sem framework adicional |
| ExcelJS | ^4.4.0 — planilhas |
| dotenv | ^17.2.3 — configuração |
| node:crypto | AES-256-GCM e hashes |
| SAP Business One Service Layer | HTTPS / REST / OData |
| electron-builder | ^26.0.12 — empacotamento |
| Playwright | ^1.56.1 — testes de interface |
| pdfjs-dist | ^6.2.108 — utilitário de leitura de PDF |

As faixas correspondem ao [package.json](package.json); o lockfile registra as versões resolvidas. O histórico de desenvolvimento menciona Node.js 24.14.1, Electron 45.5.0 e electron-builder 26.18.0.

## Arquitetura

```mermaid
flowchart TD
    A["Hub — seleção do módulo"] --> B["Pedidos de compra"]
    A --> C["Notas de entrada"]
    B <-->|IPC| D["Main / Preload"]
    C <-->|IPC| D
    D --> E["Registro de módulos"]
    E --> F["Domínio, Excel e processador de pedidos"]
    E --> G["Domínio, Excel e processador de notas"]
    F --> H["Service Client compartilhado"]
    G --> H
    I["Configuração privada"] --> H
    H <-->|HTTPS / OData| J["SAP Business One"]
    F --> K["last-batch.json"]
    G --> L["last-invoices-batch.json"]
    F --> M["Relatório de pedidos"]
    G --> N["Relatório de notas"]
```

O Main centraliza configuração, arquivos, sessão e chamadas SAP. O Renderer usa IPC restrito; a origem da chamada é validada contra a janela, frame principal e página do módulo ativo.

### Estrutura do projeto

```text
SAP-Electron-Cria-oDePedidoDeCompra-NFs/
├── assets/                         # Logo, ícone e Lopes Sans
├── documentacao/                   # Manual operacional em DOCX e PDF
├── electron/
│   ├── main.cjs                    # Janela, IPC e operações
│   ├── preload.cjs                 # Ponte IPC
│   ├── modules.cjs                 # Registro dos módulos
│   ├── batch-store.cjs             # Persistência independente
│   ├── config.cjs                  # Configuração privada
│   ├── redact.cjs                  # Mascaramento de segredos
│   ├── domain.cjs                  # Domínio de pedidos
│   ├── spreadsheet.cjs             # Excel de pedidos
│   ├── processor.cjs               # Fila de pedidos
│   ├── service-layer.cjs           # Operações de pedidos
│   ├── service-client.cjs          # Transporte e sessões compartilhados
│   └── modules/invoices/
│       ├── domain.cjs              # Domínio e payload de notas
│       ├── spreadsheet.cjs         # Excel de notas
│       ├── processor.cjs           # Fila de notas
│       └── service-layer.cjs       # Consulta e criação de notas
├── scripts/
│   ├── security/
│   │   ├── envelope.cjs
│   │   ├── runtime-generator.cjs
│   │   ├── verify.cjs
│   │   └── windows-builder.cjs
│   ├── build-release.cjs
│   ├── prepare-release.cjs
│   ├── require-secure-build.cjs
│   ├── read-brand.mjs
│   ├── start.cjs
│   └── verify-ui.cjs
├── src/
│   ├── hub.html / hub.js / hub.css
│   ├── index.html                  # Pedidos
│   ├── invoices.html               # Notas
│   ├── app.js / components.js
│   └── styles.css
├── tests/
│   ├── purchases.test.cjs
│   ├── invoices.test.cjs
│   └── security.test.cjs
├── .env.example
├── .gitignore
├── CHANGELOG.md
├── package.json
├── package-lock.json
└── README.md
```

A interface preserva a identidade Lopes, com logo original, fontes Lopes Sans locais, vermelho #EB194B e verde #46DCAA para sucesso.

## Instalação e configuração

### Pré-requisitos

Windows x64, Node.js 24+, npm, Git, acesso HTTPS ao Service Layer e usuário autorizado a consultar cadastros e criar documentos de compras. Homologue cadastros, UDFs, séries fiscais e permissões na base de testes.

```powershell
git clone https://github.com/yolmat/SAP-Electron-Cria-oDePedidoDeCompra-NFs.git
cd SAP-Electron-Cria-oDePedidoDeCompra-NFs
npm ci
Copy-Item .env.example .env
```

Preencha a configuração local com os dados autorizados. Exemplo fictício:

```dotenv
SAP_BASE_URL=https://sap.exemplo.com:50000/b1s/v1/
SAP_COMPANY_DB=BASE_HOMOLOGACAO
SAP_USERNAME=usuario_integracao
SAP_PASSWORD=
SAP_TIMEOUT_MS=60000
SAP_TLS_REJECT_UNAUTHORIZED=true
```

| Variável | Finalidade |
| --- | --- |
| SAP_BASE_URL | URL HTTPS do Service Layer |
| SAP_COMPANY_DB | Base de destino |
| SAP_USERNAME | Usuário SAP |
| SAP_PASSWORD | Senha SAP |
| SAP_TIMEOUT_MS | Timeout; padrão 60000 ms, mínimo 1000 |
| SAP_TLS_REJECT_UNAUTHORIZED | Validação do certificado TLS; habilitada por padrão |

**Atenção:** o código permite desabilitar a validação de certificado com SAP_TLS_REJECT_UNAUTHORIZED=false. Isso compromete a autenticação do servidor TLS; mantenha a validação ativa e corrija a cadeia de certificados, especialmente em produção.

Em desenvolvimento, o Main lê o .env na raiz ou, se ausente, na pasta userData. Variáveis herdadas têm precedência em snapshot privado. Em produção, exige o envelope cifrado correspondente, sem fallback para plaintext.

```powershell
npm start
```

## Guia de utilização

1. Selecione o módulo no hub e verifique a conexão.
2. Baixe o modelo atualizado e preencha a primeira aba.
3. Anexe a planilha. Aguarde a leitura e as consultas preparatórias.
4. Confira os dados e os identificadores retornados pelo SAP.
5. Corrija linhas inválidas e reimporte quando necessário.
6. Clique em Enviar ao SAP e confirme quantidade e base.
7. Acompanhe os retornos e exporte o resultado antes de substituir o lote.
8. Use Voltar ao início para alternar de módulo.

Durante operações, envio, importação, exportação, troca de módulo e fechamento normal da janela ficam bloqueados. Cada módulo preserva seu próprio histórico.

### Validações comuns

- Arquivos XLSX ou XLSM, até 20 MB e 50.000 linhas.
- Cabeçalho na primeira linha e dados a partir da segunda, com ordem fixa.
- Cabeçalhos normalizados quanto a acentos, caixa e caracteres não alfanuméricos.
- Fórmulas nos campos de entrada não são aceitas; cole valores.
- Datas Excel, números seriais de data, DD/MM/AAAA ou AAAA-MM-DD; anos de 1900 a 2100.
- Linhas vazias nos campos do modelo são ignoradas; utilize somente as colunas previstas.
- Dados inválidos bloqueiam o envio do lote. Erros de consulta excluem a linha afetada do envio; as linhas pendentes precisam estar preparadas.

## Módulo 1 — Pedidos de compra

### Layout da planilha

Modelo: `Lopes_Planilha_Pedidos_Compra.xlsx`. Todos os 12 campos são obrigatórios.

| Col. | Cabeçalho Excel | Destino / regra |
| --- | --- | --- |
| A | Código do Fornecedor | CardCode (texto) |
| B | Data de Documento | DocDate (data) |
| C | Data de Vencimento | DocDueDate (data) |
| D | NFSE | NumAtCard (texto) |
| E | Sigla da Empresa Lopes | Consulta BusinessPlaces → BPLID |
| F | Deposito | DocumentLines[0].WarehouseCode (texto) |
| G | Item | DocumentLines[0].ItemCode (texto) |
| H | Quantidade | DocumentLines[0].Quantity (número positivo) |
| I | Valor do Pedido | DocumentLines[0].Price (preço unitário positivo) |
| J | Centro de Custo | DocumentLines[0].CostingCode (texto) |
| K | Natureza do Rendimento | U_TX_CodNatRend (texto no cabeçalho) |
| L | Usuário | E-mail → EmployeesInfo.EmployeeID |

A grafia legada Código do Fonecedor também é aceita. Use o modelo 1.1.1: versões anteriores não possuem todos os campos obrigatórios. Preserve zeros à esquerda em códigos, NFSE, depósito e natureza do rendimento usando células de texto.

### Regras de negócio

- Uma linha cria um pedido com um item, sem agrupamento por fornecedor ou NFSE.
- BPLID identifica a empresa e é obtido por sigla; WarehouseCode vem exclusivamente da coluna F, sem consulta ou derivação do BPLID.
- DocumentsOwner recebe o EmployeeID consultado pelo e-mail.
- Natureza do Rendimento é obrigatória e enviada como string no cabeçalho.
- Price é o preço unitário, não o total: quantidade 2 e Price 100 representam valor-base de 200 antes das demais regras SAP. Não existe DocTotal no payload.
- Quantidade pode ser fracionada. Valores brasileiros como 1.250,50 são aceitos; prefira células numéricas para evitar ambiguidade de separadores.
- Usage é a constante textual "16"; Comments é "Pedido de compra criado via API".

A tabela apresenta 16 colunas (situação + 12 entradas + BPLID, WarehouseCode e EmployeeID). Não há validação de duplicidade de NFSE no módulo de pedidos.

### Consultas e criação

```http
GET /b1s/v1/BusinessPlaces?$filter=U_UPP_SiglaEmpresa eq 'SIGLA'&$select=BPLID
GET /b1s/v1/EmployeesInfo?$filter=eMail eq 'usuario@example.com'&$select=EmployeeID
POST /b1s/v1/PurchaseOrders
```

Cada consulta precisa resolver exatamente um cadastro com identificador inteiro positivo. O cache de siglas/e-mails vale apenas durante a preparação do lote. Os identificadores já conferidos são reutilizados na criação, sem repetir essas consultas.

### Exemplo de payload

Códigos fictícios, apenas para ilustrar o contrato da API:

```json
{
  "CardCode": "FPJ000001",
  "DocDate": "2026-12-14",
  "DocDueDate": "2026-12-20",
  "NumAtCard": "001270",
  "BPL_IDAssignedToInvoice": 12,
  "DocumentsOwner": 29,
  "U_TX_CodNatRend": "0001",
  "Comments": "Pedido de compra criado via API",
  "DocumentLines": [
    {
      "ItemCode": "ITEM-EXEMPLO",
      "Quantity": 1,
      "Price": 1250.50,
      "WarehouseCode": "0007",
      "CostingCode": "CC01",
      "Usage": "16"
    }
  ]
}
```

DocumentsOwner, BPL_IDAssignedToInvoice, Quantity e Price são números; os demais campos do exemplo são strings. Total, impostos, contabilização e eventuais procedimentos de aprovação são determinados pelo SAP. A aplicação não implementa acompanhamento de aprovações ou criação de esboços como fluxo separado.

## Módulo 2 — Notas fiscais de entrada

### Layout da planilha

Modelo: `Lopes_Planilha_Notas_Entrada.xlsx`. Todos os três campos são obrigatórios.

| Col. | Cabeçalho Excel | Destino / regra |
| --- | --- | --- |
| A | Código do Pedido | DocNum do pedido de compra |
| B | Data de Documento | DocDate da nota |
| C | Data de Vencimento | DocDueDate da nota |

O código do pedido é um inteiro positivo até 2147483647. O módulo bloqueia números de pedido repetidos na planilha e verifica também a unicidade do DocEntry entre linhas preparadas para envio.

### Consulta do pedido-base

```http
GET /b1s/v1/PurchaseOrders?$filter=DocNum eq 12345&$select=DocEntry,CardCode,NumAtCard,BPL_IDAssignedToInvoice
```

A consulta percorre as páginas e exige exatamente um pedido válido. DocEntry, fornecedor, filial e NumAtCard são recuperados para conferência, com cache por DocNum durante a preparação.

| Campo da nota | Origem |
| --- | --- |
| CardCode | Fornecedor do pedido |
| BPL_IDAssignedToInvoice | Filial do pedido |
| DocDate / DocDueDate | Planilha |
| SequenceCode | -2 (number) |
| SequenceModel | "46" (string fixa desde 1.1.1) |
| SequenceSerial | NumAtCard do pedido convertido para inteiro |
| DocumentLines[0].BaseType | 22 (pedido de compra) |
| DocumentLines[0].BaseEntry | DocEntry do pedido |
| DocumentLines[0].BaseLine | 0 (primeira linha) |

SequenceSerial aceita somente dígitos representando inteiro positivo até 2147483647. O valor textual 001270 torna-se 1270; NF-1270 e valores vazios são rejeitados. O modelo não permite sobrescrever SequenceModel nem escolher outra BaseLine.

A tabela possui dez colunas: situação, três entradas e fornecedor, filial, SequenceCode, número da nota (SequenceSerial), DocEntry do pedido e BaseLine.

### Exemplo de payload

```http
POST /b1s/v1/PurchaseInvoices
Content-Type: application/json
```

```json
{
  "CardCode": "FPJ000001",
  "BPL_IDAssignedToInvoice": 12,
  "DocDate": "2026-12-14",
  "DocDueDate": "2026-12-20",
  "SequenceCode": -2,
  "SequenceModel": "46",
  "SequenceSerial": 1270,
  "DocumentLines": [
    {
      "BaseType": 22,
      "BaseEntry": 37409,
      "BaseLine": 0
    }
  ]
}
```

> **Limites:** somente a primeira linha do pedido é vinculada. Não há cópia das demais linhas, agrupamento ou alteração explícita do pedido-base. O código não consulta previamente aprovação, saldo aberto da linha, status de cancelamento nem existência de outra nota vinculada. O SAP aplica suas próprias validações. Confirme essas condições e homologue o modelo fiscal antes de operar em produção.

## Integração SAP Business One

Base de referência: /b1s/v1/.

| Método | Endpoint | Finalidade |
| --- | --- | --- |
| POST | /Login | Autenticação |
| GET | /BusinessPlaces | BPLID por sigla |
| GET | /EmployeesInfo | EmployeeID por e-mail |
| POST | /PurchaseOrders | Criar pedido |
| GET | /PurchaseOrders | Consultar pedido-base |
| POST | /PurchaseInvoices | Criar nota de entrada |
| POST | /Logout | Encerrar sessão |

O [service-client.cjs](electron/service-client.cjs) concentra HTTPS, cookies, timeout, paginação, renovação de sessão e mascaramento. Os parâmetros OData são codificados e apóstrofos escapados nas buscas textuais. Links de paginação fora da origem/base, ciclos e mais de 1.000 páginas são recusados.

A sessão é renovada conforme a validade calculada; um GET com HTTP 401 renova a sessão e repete a consulta uma vez. POST de criação nunca é repetido automaticamente. O teste de conexão faz Login e Logout. Preparação e criação têm sessões próprias, com tentativa de Logout depois de todos os trabalhadores.

### Fluxo dos dois módulos

```mermaid
flowchart TD
    A["Selecionar módulo e importar Excel"] --> B["Validar planilha"]
    B --> C["Login — preparação"]
    C --> D{"Módulo"}
    D -->|Pedidos| E["Consultar filial e usuário"]
    D -->|Notas| F["Consultar pedido-base"]
    E --> G["Persistir dados resolvidos e Logout"]
    F --> G
    G --> H{"Linhas válidas e pendentes preparadas?"}
    H -->|Não| I["Corrigir e reimportar"]
    H -->|Sim| J["Confirmar quantidade e base"]
    J --> K["Login — criação"]
    K --> L["Persistir intenção antes do POST"]
    L --> M{"Módulo"}
    M -->|Pedidos| N["POST PurchaseOrders"]
    M -->|Notas| O["POST PurchaseInvoices"]
    N --> P["Classificar retorno por linha"]
    O --> P
    P --> Q["Salvar resultados e Logout"]
    Q --> R["Exportar relatório Excel"]
```

## Status, persistência e relatórios

| Estado | Significado |
| --- | --- |
| Sem envio | Pendente; precisa estar preparado para envio |
| Consultando filial e usuário / Consultando pedido | Preparação em andamento |
| Enviando | Criação em andamento |
| Pedido criado / Nota criada | Resposta com DocEntry e DocNum inteiros positivos |
| Não criado / Não criada | Erro definitivo de consulta ou criação |
| Dados inválidos | Corrigir planilha |
| Conferir no SAP | Resultado incerto após tentativa de criação |

Timeout, desconexão, HTTP 408/5xx ou sucesso sem identificadores válidos podem indicar resultado incerto. Não reenvie sem confirmar diretamente no SAP. A falha de login inicial preserva os pendentes. A intenção é salva antes do POST; falhas de persistência interrompem o processamento conforme os controles dos trabalhadores.

Na pasta userData (normalmente %APPDATA%/lopes-pedidos-compra-sap/), cada módulo possui seu arquivo:

| Módulo | Histórico | Relatório XLSX | Colunas |
| --- | --- | --- | ---: |
| Pedidos | last-batch.json | Lopes_Resultado_Pedidos_Compra.xlsx | 20 |
| Notas | last-invoices-batch.json | Lopes_Resultado_Notas_Entrada.xlsx | 14 |

O relatório inicia com Pedido ou Nota (DocNum criado), seguido das colunas da interface, retorno Service Layer, DocEntry criado e resposta SAP mascarada. A gravação é serializada por módulo via arquivo temporário e renomeação. Falha em um histórico não elimina o outro.

Envios interrompidos são recuperados como incertos. Consultas interrompidas exigem nova importação; pendentes preparados preservam os identificadores. Históricos legados de dez/onze colunas de pedidos mantêm sucessos e resultados incertos; pendentes sem depósito ou natureza exigem correção com o modelo atual.

Não há idempotência global entre importações nem consulta transacional de duplicidade. Sucessos, erros definitivos e resultados incertos não são reenviados no mesmo lote. Exporte antes de substituir o histórico. Os arquivos de lote e relatórios contêm dados financeiros e não são cifrados pelo mecanismo de configuração.

## Scripts disponíveis

| Comando | Finalidade |
| --- | --- |
| npm start | Iniciar aplicação |
| npm test | Executar suíte completa |
| npm run test:security | Testes de segurança |
| npm run test:ui | Interface com SAP simulado |
| npm run test:ui:packaged | Interface empacotada |
| npm run build | ZIP |
| npm run build:portable | Portátil |
| npm run build:installer | Setup NSIS |
| npm run build:all | Todos os formatos |

## Build e distribuição

| Formato | Diretório |
| --- | --- |
| ZIP | dist/secure/zip |
| Portátil | dist/secure/portable |
| NSIS | dist/secure/nsis |
| Todos | dist/secure/all |

```powershell
npm run build:all
```

Distribua o ZIP completo, o portátil ou o Setup. No ZIP, extraia tudo e execute Lopes Pedidos de Compra SAP.exe. O computador de destino não necessita Node.js. Os dois modelos Excel e LEIA-ME.md acompanham os distribuíveis. Produto: Lopes Pedidos de Compra SAP; appId: br.com.lopes.pedidoscomprasap. O instalador mantém a identidade de instalação anterior. Não há certificado de assinatura de código configurado.

O build direto por electron-builder é bloqueado; use os scripts npm. O módulo windows-builder.cjs oferece compatibilidade de geração do desinstalador NSIS usando interfaces internas do empacotador; revalide essa adaptação em upgrades e homologue instalação/desinstalação no destino.

## Configuração protegida

O orquestrador cifra integralmente os bytes do .env usando somente APIs nativas de node:crypto.

| Parâmetro | Implementação |
| --- | --- |
| Algoritmo | AES-256-GCM |
| Chave | 32 bytes aleatórios por build |
| IV | 12 bytes aleatórios |
| Tag | 16 bytes |
| Envelope | JSON v, alg, iv, tag, data; Base64 nos campos binários |
| AAD | Identificador versionado e autenticado |
| Configuração | resources/.env.enc |
| Runtime | electron/secure-runtime.cjs, gerado dentro de app.asar |

```mermaid
flowchart TD
    A[".env original"] --> B["Gerar chave e IV / cifrar"]
    B --> C["Validar round-trip autenticado"]
    C --> D["Staging exclusivo: envelope e runtime"]
    D --> E["Empacotar com ASAR"]
    E --> F["Inspecionar ASAR e arquivos"]
    F --> G["Validar ZIP e payloads Portable / NSIS"]
    G --> H{"Validação aprovada?"}
    H -->|Sim| I["Artefatos + SECURITY-VALIDATION.json"]
    H -->|Não| J["Interromper build e limpar saída inválida"]
```

O pipeline prepara os modelos e instruções, exclui .env legível, chaves, mapas de código e scripts de build, inspeciona artefatos e confere hashes. O staging temporário é removido. O runtime reconstrói material de chave mascarado e autentica o envelope antes de interpretar a configuração. Não há vínculo a máquina ou usuário nem servidor de descriptografia.

Na versão empacotada, a configuração é autenticada e descriptografada em memória exclusivamente no Main; ausência, adulteração ou incompatibilidade interrompem a inicialização. Não há reconstrução de .env em disco ou fallback para plaintext. Overrides herdados são mantidos em snapshot privado; chaves da configuração são removidas do ambiente herdável antes da janela. Credenciais não são publicadas pelo IPC.

Para atualizar a configuração embarcada, altere a origem e refaça o build completo. Não misture ASAR e envelope de builds diferentes. Não versione configuração, chaves, staging ou artefatos sensíveis.

> **Limite de segurança:** uma chave distribuída junto à aplicação pode ser recuperada por engenharia reversa. ASAR e ofuscação não constituem criptografia por si mesmos. O mecanismo reduz exposição casual, mas não impede inspeção de memória ou recuperação por quem controla o computador. Para manter segredos fora do cliente, considere um backend autenticado com credenciais no servidor.

## Segurança e boas práticas

- HTTPS com validação de certificado habilitada.
- ContextIsolation e sandbox ativos; Node Integration desabilitado no Renderer.
- IPC restrito e validado por origem; navegação externa bloqueada.
- Mascaramento de credenciais e sessão em erros e retornos.
- Permissões mínimas, confirmação da base e homologação de regras fiscais e contábeis.
- Conferência de aprovação e disponibilidade dos documentos-base antes de criar notas.
- Proteção dos relatórios, planilhas e históricos locais.

## Testes e validação

```powershell
npm test
npm run test:security
npm run test:ui
npm run test:ui:packaged
```

O [CHANGELOG.md](CHANGELOG.md) registra, em 14/12/2026, 40 testes aprovados na versão 1.1.1, regressão Electron em desenvolvimento e empacotado, geração e inspeção dos três distribuíveis e conferência dos novos campos e hashes. São resultados históricos, não uma nova execução. Os testes utilizam SAP simulado e credenciais fictícias; não criam pedidos ou notas reais.

Homologação no SAP efetivo, instalação em outro computador e validação fiscal continuam necessárias.

## Documentação e histórico

- [Manual operacional EBC (PDF)](documentacao/Cria%C3%A7%C3%A3o%20de%20pedidos%20e%20notas%20-%20EBC.pdf)
- [Manual operacional EBC (DOCX)](documentacao/Cria%C3%A7%C3%A3o%20de%20pedidos%20e%20notas%20-%20EBC.docx)
- [CHANGELOG.md](CHANGELOG.md) — histórico de versões, decisões e validações.

## Projetos relacionados

- [SAP-Electron-Conciliacao](https://github.com/yolmat/SAP-Electron-Conciliacao) — recebimentos em lote.
- [SAP-Electron-CancelamentoDeCr](https://github.com/yolmat/SAP-Electron-CancelamentoDeCr) — cancelamento de recebimentos.
- [SAP-Electron-CancelamentoNFs](https://github.com/yolmat/SAP-Electron-CancelamentoNFs) — cancelamento de notas.
- [SAP-Electron-CriacaoDePedidos](https://github.com/yolmat/SAP-Electron-CriacaoDePedidos) — pedidos de venda.

## Referências

- [SAP Business One — Service Layer API Reference](https://help.sap.com/doc/056f69366b5345a386bb8149f1700c19/10.0/en-US/Service%20Layer%20API%20Reference.html)
- [SAP SDK — SequenceSerial](https://help.sap.com/doc/089315d8d0f8475a9fc84fb919b501a3/10.0/en-US/SDKhelp/SAPbobsCOM~Documents~SequenceSerial.html)
- [Electron](https://www.electronjs.org/docs/latest/)
- [Node.js — Crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html)
- [ExcelJS](https://github.com/exceljs/exceljs)
- [electron-builder](https://www.electron.build/)

---

<div align="center">
  <strong>Lopes Pedidos de Compra SAP</strong><br>
  Automação de processos financeiros e fiscais · SAP Business One
</div>
