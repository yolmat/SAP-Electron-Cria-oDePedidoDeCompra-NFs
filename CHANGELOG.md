# Changelog

## 1.1.1 — 2026-12-14

- Adicionada a coluna obrigatória Natureza do Rendimento em K, entre Centro de Custo (J) e Usuário (L), no modelo de pedidos de compra. Leitura, tabela, exportação e payload usam U_TX_CodNatRend como texto no cabeçalho de PurchaseOrders.
- Planilha de pedidos passa a doze colunas; tabela possui dezesseis, incluindo situação e identificadores consultados. Notas mantêm o modelo de três colunas e a tabela existente.
- Acrescentado SequenceModel fixo como string "46" no payload de PurchaseInvoices, sem campo na planilha nem possibilidade de sobrescrita pelos dados importados.
- Recuperação dos históricos de dez/onze colunas preserva pedidos criados, resultados incertos, usuário e depósito. Linhas pendentes sem natureza exigem o novo modelo, sem atribuição automática de valor fiscal.
- Atualizados electron/domain.cjs, electron/spreadsheet.cjs, electron/modules/invoices/domain.cjs, src/hub.html, versões em package.json/package-lock.json, testes, verificação de interface e README.md. Sem novas dependências; rotas e credenciais mantidas.
- Testes ampliados para conferir posição K/L, campo fiscal textual no cabeçalho, exportação, recuperação do histórico e SequenceModel fixo textual.



- Validação inicial: 40 testes aprovados, cobrindo campos novos, compatibilidade de históricos e regressão dos dois módulos, com credenciais fictícias.

- Validação final 1.1.1: fluxo Electron em desenvolvimento e produção aprovado com SAP simulado. npm run build:all gerou ZIP, portátil e Setup inspecionados; modelo de doze colunas e posições K/L conferidos no pacote. Hashes do ASAR/configuração confirmados; staging limpo. Nenhum pedido ou nota real criado.

## 1.1.0 — 2026-12-14

- Adicionado hub inspirado no projeto FaturamentoEmMassa, com acesso aos módulos Pedidos de compra e Notas de entrada, fonte Lopes Sans, paleta e logos existentes.
- Preservadas as regras e a planilha de onze colunas do módulo de pedidos, incluindo WarehouseCode a partir de Deposito. Nome do produto, appId e identificador interno mantidos para atualização da instalação existente.
- Criado módulo electron/modules/invoices/ com domínio, modelo/leitor/relatório Excel, consulta de PurchaseOrders e POST PurchaseInvoices.
- Modelo de notas com três campos obrigatórios. Tabela com dez colunas exibe entradas, dados consultados e constantes; notas exportadas com Nota na primeira coluna.
- Consulta por DocNum inclui DocEntry, CardCode, NumAtCard e BPL_IDAssignedToInvoice, com paginação. NumAtCard convertido estritamente para SequenceSerial numérico. Constantes SequenceCode -2, BaseType 22 e BaseLine 0.
- Criados electron/modules.cjs, electron/batch-store.cjs, electron/service-client.cjs e src/hub.html, hub.js, hub.css, invoices.html. Main/Preload e componentes adaptados à navegação e ao isolamento de lotes.
- Transporte/autenticação compartilhados entre módulos; sessões e processamento com até cinco chamadas simultâneas e logout após todas. Resultados incertos não repetem POST.
- Histórico legado de pedidos preservado em last-batch.json; notas usam last-invoices-batch.json. Navegação bloqueada durante operações. IPC valida página, janela e módulo ativo.
- Atualizados scripts de preparação/build para incluir os dois modelos e manter a criptografia automática do .env. Nenhuma dependência adicionada; credenciais, endpoints-base e identidade de instalação mantidos.
- Acrescentados testes de domínio/API/Excel/processamento/notas, persistência isolada e navegação do hub com ambos os módulos.
- Decisões: três colunas do Excel explicitamente listadas; destino PurchaseInvoices conforme objetivo; $select ampliado para conter todos os campos usados. Consulta na importação permite conferir os dados antes do POST.
- Limites: apenas BaseLine 0 conforme regra solicitada; NumAtCard deve ser inteiro compatível com SequenceSerial; sem idempotência entre reimportações; homologação real e em outra máquina ainda necessária. Mantidas as limitações de chave distribuída e assinatura de código dos builds anteriores.



- Validação inicial: 37 testes aprovados; fluxo Electron com SAP simulado aprovado nos dois módulos, incluindo navegação, relatórios e recuperação após reiniciar. Nenhum pedido ou nota real criado.

- Validação final 1.1.0: npm run test:ui:packaged aprovado nos dois módulos; npm run build:all gerou ZIP, portátil e Setup inspecionados. Os dois modelos acompanham o pacote (11 e 3 colunas). Hashes do ASAR e configuração conferem com SECURITY-VALIDATION.json; staging limpo. Nenhum pedido ou nota real criado.

## 1.0.2 — 2026-12-14

- Coluna obrigatória Deposito adicionada em F, após Sigla da Empresa Lopes; modelo Excel agora tem onze colunas. Modelo, leitor, tabela e exportação usam o novo campo.
- WarehouseCode usa exclusivamente Deposito, como string; preserva códigos textuais com zeros à esquerda. BPL_IDAssignedToInvoice continua numérico, resolvido pela sigla da filial durante a importação.
- Histórico antigo de dez colunas preserva pedidos e resultados incertos; pendentes sem depósito exigem novo modelo, sem assumir o BPLID como depósito.
- Atualizados electron/domain.cjs, electron/spreadsheet.cjs, testes de compras/segurança, scripts/verify-ui.cjs, package.json, package-lock.json e README.md. Nenhuma dependência adicionada; rotas, credenciais, consulta de usuário e limite de cinco chamadas mantidos.
- Acrescentadas verificações de depósito independente, tipos, zeros, modelo antigo e recuperação do histórico.


- Validação inicial: 25 testes aprovados; fluxo Electron de desenvolvimento aprovado com SAP simulado e depósito "0007" separado do BPLID 12. Nenhum pedido real criado.

- Validação final 1.0.2: npm run test:ui:packaged aprovado; npm run build:all concluiu ZIP, portátil e Setup, todos inspecionados. Hashes do ASAR/configuração conferem com SECURITY-VALIDATION.json; temporários de build removidos. Nenhum pedido real criado.

## 1.0.1 — 2026-12-14

- Consultas de filial e usuário movidas para a importação, com login/logout próprios, cache por lote e limite de cinco trabalhadores. Anexar não cria pedidos.
- Tabela e exportação exibem BPLID, WarehouseCode e EmployeeID; os dez campos da planilha permanecem iguais.
- Criação usa os IDs previamente conferidos e não repete consultas. Lotes pendentes sem consultas concluídas ficam bloqueados até reimportação.
- Payload valida/converte todos os tipos solicitados: strings para códigos/datas/comentário/Usage; números para empresa, responsável, quantidade e preço.
- Acrescentados testes dos tipos e do fluxo em duas etapas, inclusive cache, concorrência e ausência de consultas durante envio.


- Validação 1.0.1: 22 testes aprovados; fluxo Electron de desenvolvimento e produção aprovado com SAP simulado, conferindo IDs antes do envio e nenhuma consulta adicional durante a criação.
- ZIP, portátil e Setup 1.0.1 gerados e inspecionados; hashes confirmados após os testes. Nenhum pedido real criado.

## 1.0.0 — 2026-12-14

- Criado aplicativo independente Lopes Pedidos de Compra SAP, appId br.com.lopes.pedidoscomprasap, para Windows x64.
- Criados domínio, leitor/modelo/relatório Excel, Main/Preload, transporte Service Layer e processador de lotes desacoplados.
- Implementados os dez campos explicitamente listados, incluindo NFSE; tabela de onze colunas (situação + entradas). As menções contraditórias a 9/14/40 colunas não geram campos fictícios.
- Consultas de BPLID por sigla e EmployeeID por e-mail, cache por lote e paginação com controle de origem. Ausência e ambiguidade impedem criação da linha.
- POST PurchaseOrders individual por linha, mesma informação de filial em empresa/depósito, Comments fixo e Usage 16.
- Até cinco trabalhadores; sessão encerrada depois de todas as chamadas. POST sem repetição automática, registro de intenção antes do envio e classificação de resultado incerto.
- Modelo com dez colunas obrigatórias; datas BR/ISO e valores brasileiros; validação de fórmulas/tipos; exportação com Pedido, retornos e IDs SAP.
- Interface Lopes sem sidebar/footer, fonte local, logo original, progresso, status atualizado por requisição, busca/filtros e rolagem com cabeçalho fixo.
- Herdados/adaptados config.cjs, redact.cjs, scripts/build-release.cjs, scripts/security/ e .gitignore para configuração criptografada, Main isolado, inspeção e limpeza do staging.
- Reutilizados Electron, electron-builder, exceljs e dotenv; nenhuma dependência adicional de produção.
- Configuração local preparada para a base de testes solicitada, sem exposição de credenciais no Renderer ou arquivos de exemplo.
- Criados testes de domínio, consultas, concorrência, cache, Excel e segurança; verificação do Electron com SAP simulado.
- Documentadas as escolhas: dez campos reais; Price como preço unitário; WarehouseCode textual com o mesmo BPLID; um pedido por linha; datas ISO convencionais.
- Limites: idempotência não é garantida pelo endpoint padrão; conferir resultados incertos no SAP antes de reimportar; chave distribuída recuperável por engenharia reversa; cadastros/depósito e regras fiscais dependem da homologação SAP; executáveis sem assinatura de código configurada.

### Validação desta entrega

- npm test: 19 testes aprovados, zero falhas.
- npm run test:ui: fluxo completo aprovado no desenvolvimento.
- npm run test:ui:packaged: fluxo completo aprovado no executável de produção.
- npm run build:all: ZIP, portátil e Setup 1.0.0 gerados e aprovados pela inspeção de segurança.
- Hashes do ASAR e da configuração cifrada reconferidos após os testes; staging removido.
- Nenhum pedido real criado e nenhum instalador executado sobre instalações existentes.
