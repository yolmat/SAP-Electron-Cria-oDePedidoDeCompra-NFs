# Lopes Pedidos de Compra SAP

Aplicativo desktop Windows com dois módulos para criar pedidos de compra e notas de entrada no SAP Business One a partir de Excel. Projeto independente em `CriaçãoDePedidosCompraEmMassa - Fiscal - B1`, versão 1.1.1, reutilizando a identidade e a estrutura segura dos aplicativos Lopes anteriores.

## Executar

Node.js 24 e npm. Versões instaladas/verificadas: Node 24.14.1, Electron 45.5.0, electron-builder 26.18.0. Main/Preload e serviços CommonJS; Renderer em módulos ES, sem framework adicional.

```powershell
npm ci
npm start
```

O .env local foi preparado com a base de testes solicitada. Em um novo checkout, copie .env.example para .env e preencha a configuração. As credenciais nunca são disponibilizadas pelo Preload ou Renderer. Não versione o .env.

| Comando | Resultado |
| --- | --- |
| npm test | Regras de compras, integração simulada, Excel e segurança |
| npm run test:ui | Fluxo completo no Electron com SAP simulado |
| npm run test:ui:packaged | Mesmo fluxo no executável empacotado |
| npm run build | ZIP em dist/secure/zip |
| npm run build:portable | EXE portátil em dist/secure/portable |
| npm run build:installer | Setup NSIS em dist/secure/nsis |
| npm run build:all | ZIP, portátil e Setup em dist/secure/all |

Distribua o Setup, o portátil ou o ZIP completo. O EXE de win-unpacked precisa dos arquivos vizinhos. Nome do produto: Lopes Pedidos de Compra SAP. Identificador: br.com.lopes.pedidoscomprasap. O projeto possui identidade própria e não substitui os programas de vendas/faturamento.

## Tela inicial e módulos

Ao abrir o aplicativo, escolha **Pedidos de compra** ou **Notas de entrada**. O botão Voltar ao início permite trocar de módulo mantendo a conferência e os resultados. Durante leitura, consulta, gravação e envio, a troca de módulo e o fechamento ficam bloqueados.

O módulo Pedidos de compra usa a planilha de doze colunas, incluindo Deposito (F) e Natureza do Rendimento (K), as consultas de filial/usuário na importação, o payload PurchaseOrders e a exportação com Pedido. A atualização mantém nome do produto, appId e nome interno do aplicativo; o instalador atualiza o mesmo produto. O lote existente continua no arquivo last-batch.json. Notas usam um arquivo separado, last-invoices-batch.json, no mesmo diretório de dados da aplicação. Falha ao ler um histórico não descarta o histórico do outro módulo.

Planilha padrão e Exportar resultado sempre correspondem ao módulo aberto. Ambos os modelos também acompanham ZIP, portátil e Setup.

## Notas de entrada — PurchaseInvoices

A primeira aba do Excel deve conter exatamente três colunas obrigatórias, nesta ordem:

| Coluna | Cabeçalho | Uso |
| --- | --- | --- |
| A | Código do Pedido | DocNum do pedido de compra, inteiro positivo |
| B | Data de Documento | DocDate da nota, data BR, ISO ou célula Excel |
| C | Data de Vencimento | DocDueDate da nota, data BR, ISO ou célula Excel |

Não há campos adicionais a preencher. Fórmulas, datas inválidas, linhas com colunas extras e códigos de pedido repetidos no mesmo arquivo são bloqueados. Os limites são os mesmos do módulo de pedidos: 20 MB e 50.000 linhas.

Ao anexar a planilha, a aplicação faz Login e consulta PurchaseOrders por DocNum, com paginação e cache por pedido no lote. O $select inclui **DocEntry,CardCode,NumAtCard,BPL_IDAssignedToInvoice**. A consulta precisa retornar exatamente um pedido com todos esses campos válidos. Ausência, ambiguidade ou dados incompatíveis geram o motivo na linha e impedem seu envio. Ao terminar todas as consultas, faz Logout. Anexar não cria notas.

A tabela possui dez colunas: Situação; Código do Pedido; Data de Documento; Data de Vencimento; Fornecedor; Filial; SequenceCode; Número da Nota; DocEntry do Pedido; BaseLine. As três primeiras informações de dados vêm do Excel; as demais vêm do pedido ou das constantes. BaseType 22 é constante e está informado no resumo do módulo. O cabeçalho e a situação permanecem fixos durante a rolagem. A contagem exibe linhas importadas, notas criadas, sem envio e com pendência.

Enviar ao SAP abre uma nova sessão e envia uma nota por linha preparada, com até cinco chamadas simultâneas. Os dados consultados e exibidos são reutilizados, sem nova consulta de pedido durante o POST. O resultado é atualizado por requisição; o Logout ocorre depois de todas as chamadas. Linhas com erro de consulta não são enviadas; linhas inválidas precisam ser corrigidas antes de processar o lote.

O destino de criação é **POST PurchaseInvoices**. A referência a PurchaseOrders na descrição de envio foi interpretada como referência à consulta do documento-base, pois o módulo solicitado cria notas de entrada. O payload tem esta forma:

```json
{
  "CardCode": "FPJ004074",
  "BPL_IDAssignedToInvoice": 12,
  "DocDate": "2026-12-14",
  "DocDueDate": "2026-12-20",
  "SequenceCode": -2,
  "SequenceModel": "46",
  "SequenceSerial": 1270,
  "DocumentLines": [{ "BaseType": 22, "BaseEntry": 37409, "BaseLine": 0 }]
}
```

CardCode é texto; filial, SequenceCode, SequenceSerial, BaseType, BaseEntry e BaseLine são números. SequenceModel é sempre a string "46", incluída automaticamente, sem campo na planilha de notas. SequenceSerial vem de NumAtCard do pedido. Só são aceitos inteiros positivos até 2147483647, sem prefixos, separadores ou perda silenciosa de caracteres. Por exemplo, NumAtCard textual 001270 é enviado como número 1270. NumAtCard vazio ou NF-1270 gera erro na linha. Essa propriedade numérica está documentada na [referência oficial SAP](https://help.sap.com/doc/089315d8d0f8475a9fc84fb919b501a3/10.0/en-US/SDKhelp/SAPbobsCOM~Documents~SequenceSerial.html). A entidade de criação está na [referência do Service Layer](https://help.sap.com/doc/056f69366b5345a386bb8149f1700c19/10.0/en-US/Service%20Layer%20API%20Reference.html).

A regra solicitada usa somente a **linha 0** do pedido. Não há agrupamento de pedidos, cópia automática de outras linhas nem alteração do pedido de origem. As demais regras fiscais são avaliadas pelo SAP. Homologue a operação na base de testes antes do uso operacional.

O montador, leitor e processador ficam em electron/modules/invoices/. O arquivo service-layer.cjs desse módulo contém getOrder e createInvoice; autenticação, cookies, HTTP, paginação e mascaramento são compartilhados em electron/service-client.cjs. Nenhuma função IPC retorna credenciais.

O relatório de notas começa pela coluna **Nota**, contendo o DocNum criado, e inclui situação, dados consultados, retorno Service Layer, DocEntry da nota e resposta SAP mascarada. Notas bem-sucedidas ficam Nota criada. Falhas exibem código/motivo SAP; timeout, conexão interrompida ou sucesso sem identificadores ficam Conferir no SAP e não são repetidos automaticamente. Envios interrompidos recuperados também ficam incertos.

A aplicação impede repetição dentro do lote; o endpoint não oferece uma chave de idempotência transacional neste fluxo. Antes de reimportar o mesmo pedido, confira o SAP, especialmente quando houver resultado incerto.

## Planilha padrão — Pedidos de compra

O modelo possui **doze campos**, incluindo **Natureza do Rendimento na coluna K** e **Deposito na coluna F**, após Sigla da Empresa Lopes. A tabela possui **16 colunas: situação + doze entradas + BPLID, WarehouseCode e EmployeeID**. BPLID e EmployeeID são consultados no SAP durante a importação; WarehouseCode vem exclusivamente de Deposito. Baixe o novo modelo: arquivos antigos precisam incluir os campos obrigatórios atuais, incluindo Natureza do Rendimento (K) e Usuário (L).

Primeira aba, cabeçalho na linha 1 e dados a partir da linha 2:

| # | Cabeçalho | Destino/regra |
| --- | --- | --- |
| 1 | Código do Fornecedor | CardCode, texto obrigatório |
| 2 | Data de Documento | DocDate, data obrigatória |
| 3 | Data de Vencimento | DocDueDate, data obrigatória |
| 4 | NFSE | NumAtCard, texto obrigatório |
| 5 | Sigla da Empresa Lopes | Consulta BusinessPlaces para obter BPLID |
| 6 | Deposito | WarehouseCode, texto obrigatório, independente do BPLID |
| 7 | Item | ItemCode, texto obrigatório |
| 8 | Quantidade | Quantity, número positivo |
| 9 | Valor do Pedido | Price, preço unitário positivo |
| 10 | Centro de Custo | CostingCode, texto obrigatório |
| 11 | Natureza do Rendimento | U_TX_CodNatRend no cabeçalho do pedido, texto obrigatório |
| 12 | Usuário | E-mail para consulta em EmployeesInfo |

Todos os campos são obrigatórios. O cabeçalho também aceita a grafia original Código do Fonecedor; acentos e caixa são normalizados. A ordem é fixa. Formatos XLSX e XLSM, até 20 MB e 50.000 linhas. Linhas totalmente vazias são ignoradas. Fórmulas não são aceitas; cole valores.

Datas podem ser células reais de data, DD/MM/AAAA ou ISO AAAA-MM-DD. Neste projeto, ISO segue ano-mês-dia sem a inversão legada de outros aplicativos. Datas inválidas são bloqueadas.

Valores brasileiros como 1.250,50 são convertidos para números JSON. Prefira células numéricas ou vírgula decimal para preços fracionados. Quantidade pode ser fracionada. Price é o preço unitário: quantidade 2 e Price 100 resultam em uma linha cujo valor é calculado pelo SAP. Não há DocTotal no payload.

Códigos e NFSE devem ser preenchidos como texto para preservar zeros à esquerda. O modelo configura esses campos como Texto e não contém linhas faturáveis de exemplo.

## Fluxo de processamento

1. Anexar a planilha lê e valida todas as linhas. Em seguida, faz Login e consulta a filial pela sigla e o responsável pelo e-mail, com até cinco trabalhadores e cache por sigla/e-mail no mesmo lote.
2. Os resultados aparecem antes do envio: BPLID da empresa, WarehouseCode do depósito e EmployeeID do responsável, em três colunas adicionais. Os dados originais da planilha são preservados. Não são criados pedidos nesta etapa. Logout ocorre ao terminar todas as consultas.
3. Ausência ou ambiguidade de cadastro gera erro na linha, exibindo o motivo e os identificadores que puderam ser resolvidos. O botão de envio exige leitura/consulta concluídas, nenhuma linha inválida e identificadores válidos para todas as linhas pendentes. As linhas com erro de consulta não são enviadas.
4. A confirmação nativa mostra quantidade e base de destino. Um novo Login abre a sessão de criação; os IDs previamente exibidos são reutilizados sem repetir consultas de filial/usuário nesta etapa.
5. Uma linha da planilha gera um pedido com uma linha de item. Não há agrupamento por fornecedor/NFSE. Até cinco linhas são enviadas simultaneamente.
6. Antes do POST, a intenção de envio é salva. Cada retorno atualiza a tabela. Sucesso mostra Pedido criado, DocNum e DocEntry; falhas mostram o código/motivo retornado pelo Service Layer.
7. O Logout da criação aguarda todos os trabalhadores. Não existe repetição automática de POST.

A situação inicial é Sem envio. Consultas e envios têm estados próprios. Erros de rede após envio, timeout, HTTP de servidor ou sucesso sem identificadores válidos ficam Conferir no SAP. O POST nunca é repetido automaticamente. Linhas finalizadas com sucesso, erro ou resultado incerto não são reenviadas pelo mesmo lote.

Linhas inválidas bloqueiam o lote até correção e nova importação. Falha de login preserva as linhas pendentes. Falhas de persistência impedem o envio sem registro da intenção; trabalhadores em andamento são aguardados antes do logout.

A conexão pode ser verificada pelo botão do cabeçalho: Login seguido de Logout. Durante qualquer operação, importação, exportação e novo processamento ficam bloqueados; a janela também impede fechamento durante uma operação.

## Rotas

As funções reutilizáveis ficam em electron/service-layer.cjs. A especificação solicita três funções, mas define duas consultas, criação, autenticação e encerramento; cada operação foi mantida em função própria.

| Função | Método/recurso |
| --- | --- |
| login | POST Login com CompanyDB, Password e UserName da configuração privada |
| ping | Login e Logout |
| getBranch | GET BusinessPlaces?$filter=U_UPP_SiglaEmpresa eq '{sigla}'&$select=BPLID |
| getOwner | GET EmployeesInfo?$filter=eMail eq '{email}'&$select=EmployeeID |
| createOrder | POST PurchaseOrders |
| logout | POST Logout |

As consultas codificam os parâmetros, duplicam apóstrofos OData e seguem as páginas até obter todos os resultados. Links fora da origem/base SAP, ciclos e paginação excessiva são recusados. Cookies B1SESSION/ROUTEID são privados; GET com 401 renova a sessão e repete uma vez. POST não possui repetição automática.

## Payload

- CardCode: Código do Fornecedor.
- DocDate/Data de Documento e DocDueDate/Data de Vencimento em AAAA-MM-DD.
- NumAtCard: NFSE.
- BPL_IDAssignedToInvoice: BPLID numérico da consulta por sigla.
- DocumentsOwner: EmployeeID numérico da consulta por e-mail.
- U_TX_CodNatRend: Natureza do Rendimento (coluna K), texto obrigatório no cabeçalho do pedido de compra. Preencha como Texto no Excel para preservar zeros à esquerda.
- Comments: constante Pedido de compra criado via API.
- DocumentLines: um objeto com ItemCode, Quantity, Price, WarehouseCode, CostingCode e Usage.
- WarehouseCode: conteúdo obrigatório da coluna Deposito (F), enviado como string, sem derivação do BPLID. Exemplo: BPL_IDAssignedToInvoice: 12 e WarehouseCode: "0007". Preencha como Texto no Excel para preservar zeros à esquerda; não existe consulta de depósito.
- Usage: constante textual "16".

O valor informado em Price é enviado sem multiplicação local pela quantidade. A contabilização, impostos e total do documento são determinados pelo SAP. A base e os cadastros precisam ser homologados antes de uso operacional.

## Resultado e recuperação

A tabela tem situação na primeira coluna, cabeçalho fixo, rolagem horizontal/vertical, busca, filtros, paginação e indicadores de linhas lidas/criadas/sem envio/com pendência. Cabeçalhos usam Lopes Sans a 11,7 px. Células de situação permanecem abaixo do cabeçalho durante a rolagem.

Exportar resultado gera XLSX com Pedido na primeira coluna, situação, doze entradas originais, BPLID, WarehouseCode, EmployeeID, retorno SAP, DocEntry e resposta. O número do pedido é DocNum, não DocEntry.

O último lote é salvo em %APPDATA%/lopes-pedidos-compra-sap/last-batch.json, com gravação serializada por arquivo temporário/renomeação. Ao reabrir, envios interrompidos ficam incertos; consultas interrompidas e lotes antigos sem identificação resolvida exigem anexar a planilha novamente. Lotes preparados preservam os IDs consultados para o envio. Lotes antigos de dez ou onze colunas mantêm pedidos criados e envios incertos no histórico. Pendentes sem Deposito ou Natureza do Rendimento ficam inválidas e exigem reimportação com o novo modelo, sem inferir esses campos a partir de outros dados. O histórico contém dados financeiros e não é uma auditoria contábil completa. Confira o SAP antes de reimportar linhas para evitar duplicidade, especialmente resultados incertos. Não existe uma chave de idempotência transacional no endpoint padrão usado.

## Segurança e build

O pipeline dos projetos anteriores foi reutilizado. Todos os comandos distribuíveis cifram integralmente o .env com node:crypto AES-256-GCM, chave aleatória de 32 bytes por build, IV aleatório de 12 bytes e tag de 16 bytes, com envelope Base64 autenticado. O runtime ofuscado recompõe material de chave separado do envelope e funciona em outras máquinas sem servidor de descriptografia.

Em desenvolvimento, usa .env local. Em produção, app.isPackaged exige resources/.env.enc e o runtime correspondente. O Main autentica/descriptografa em memória com dotenv.parse; não recria .env no disco nem faz fallback para plaintext. Configuração ausente, adulterada ou com chave incorreta encerra a inicialização com erro seguro.

Renderer sem Node, contextIsolation=true, sandbox=true, CSP local e bloqueio de navegação/janelas externas. Preload expõe somente as ações da aplicação. Credenciais não são enviadas por IPC. Erros e retornos passam por mascaramento de credenciais e sessão.

Build protegido habilita ASAR, inclui somente arquivos necessários, exclui .env aberto, chaves, mapas e scripts de build, valida autenticação e inspeciona ZIP/portátil/Setup. Falhas interrompem o build. SECURITY-VALIDATION.json acompanha os distribuíveis aprovados; os temporários desse build são removidos.

**Uma chave distribuída junto à aplicação pode ser recuperada por engenharia reversa, independentemente da ofuscação.** ASAR e ofuscação não são criptografia nem proteção absoluta. Ao alterar credenciais/base, gere e distribua o pacote completo; não misture app.asar e .env.enc de builds diferentes. O .gitignore protege configuração, staging e artefatos. Executáveis sem certificado de assinatura de código configurado.

## Organização

| Caminho | Responsabilidade |
| --- | --- |
| electron/domain.cjs | Campos, validação, datas/números, payload e recuperação |
| electron/spreadsheet.cjs | Leitura, modelo e exportação |
| electron/service-layer.cjs | Consultas e criação do módulo de pedidos |
| electron/service-client.cjs | Sessão, cookies, HTTP, paginação e logout compartilhados |
| electron/modules/invoices/ | Domínio, Excel, consultas, payload e processamento de notas |
| electron/modules.cjs / batch-store.cjs | Registro de módulos e persistência isolada |
| electron/processor.cjs | Trabalhadores, cache, estados e persistência antes do POST |
| electron/main.cjs / preload.cjs | Janela, IPC, bloqueio de operações e histórico |
| electron/config.cjs / redact.cjs | Configuração privada e mascaramento |
| src/ | Hub, telas de pedidos/notas, componentes e estilos Lopes |
| scripts/security/ | Criptografia, runtime e inspeção de distribuíveis |
| tests/ e scripts/verify-ui.cjs | Regressão e Electron real com SAP simulado |

## Identidade e validação

Manual LOPES_ManualdaMarca_12jun20.pdf lido integralmente, 60 páginas. Logo fornecido preservado em cor/proporção/opacidade e área de proteção; fontes Lopes Sans locais. Paleta principal #eb194b, branco/preto; verde #46dcaa para sucesso e cores secundárias como apoio. Born Ready, fotos e grafismos não foram adicionados à interface operacional.

Testes usam somente credenciais fictícias e SAP simulado. Cobrem payload, obrigatoriedade, datas, valores brasileiros, cache, cinco linhas simultâneas, isolamento de erros, logout, persistência, retorno incerto, Excel, configuração cifrada e inspeção. O teste visual confere as mesmas funcionalidades no Electron e pode ser repetido no executável de produção. Nenhum pedido real é criado pelos testes; homologação SAP e em outro computador físico depende do ambiente de destino.

## Tipos enviados no JSON

CardCode, DocDate, DocDueDate, Comments, NumAtCard e U_TX_CodNatRend são strings; DocumentsOwner e BPL_IDAssignedToInvoice são números. Em DocumentLines, ItemCode, WarehouseCode, CostingCode e Usage são strings, e Quantity e Price são números. O montador do payload converte e valida os valores nessa fronteira, inclusive quando códigos numéricos chegam pela planilha.
#   S A P - E l e c t r o n - C r i a - o D e P e d i d o D e C o m p r a - N F s  
 