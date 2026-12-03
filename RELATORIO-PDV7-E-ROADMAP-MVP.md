# FlashPDV — Relatório PDV7, Gaps e Roadmap MVP Lanchonete

_Data: 2026-10-08 · Autor: Maikon_

## 1. Contexto e objetivo

Este documento compara o **PDV7** (sistema .NET em produção, amplo) com o
**FlashPDV** (reescrita em Go, em construção) e define o recorte de MVP para
**lanchonetes**.

- **Alvo do MVP:** lanchonete com atendimento **balcão + mesa + delivery**.
- **Fiscal:** emissão de **NFC-e já no v1**.
- **Princípio:** o PDV7 faz muito; o FlashPDV deve nascer enxuto — portar só o
  essencial e cortar o resto para v2.

Cobre: (1) o que o PDV7 tem; (2) melhorias possíveis no PDV7; (3) o que o
FlashPDV já tem e o que melhorar no código; (4) o que é essencial portar do
PDV7; (5) o escopo do MVP; (6) a ordem de execução no FlashPDV.

---

## 2. PDV7 — o que existe hoje

PDV desktop Windows para food service, maduro e em produção. Instalação por
loja, com vários executáveis e apps Android auxiliares.

### Stack técnica

| Camada | Tecnologia |
| --- | --- |
| Linguagem/plataforma | .NET Framework 4.8, C# |
| UI | WinForms + WPF (Xceed), navegador embarcado CefSharp/Chromium (2017) |
| Banco | SQL Server (instância `.\PDV7`) |
| ORM | Entity Framework 6 + CRUD/SQL próprio (`Fwk.CRUD.DAL`, `DAL`) |
| Arquitetura | N-tier: Model → DAL/EF → BLL → UI |
| Serviço web | ASP.NET Web API 5.2 + ASMX (SOAP legado) + Swagger; AngularJS 1.x + jQuery |
| Fiscal | NFC-e/NF-e v4.00 (Zeus.NFe/ACBr), SAT-CF-e, DANFE nativo |
| Pagamento | Stone e NTK (POS/pinpad), Pix, gateways abstraídos |
| Delivery | iFood, delivery online próprio |
| Outros | iugu (assinatura), Google Analytics (telemetria), Serilog (log) |
| Licenciamento | API própria na Azure, validação por hardware |

### Módulos executáveis

Caixa, BackOffice (retaguarda), Terminal (garçom), Configurador, Serviço de
Integração, Localizador de Balança — além de apps Android (comanda, cardápio,
saída/portaria, autoatendimento, torneira).

### Escopo funcional (≈13 domínios)

1. **Venda / frente de caixa** — touch e teclado, itens com modificações
   (adicionais/obrigatórios), desconto e acréscimo, cancelamento com motivo,
   estorno, venda por peso.
2. **Mesas e comandas** — abrir/fechar/bloquear, agrupar, transferir itens,
   painel de mesas, imprimir/dividir conta.
3. **Fluxo de caixa** — abrir/fechar caixa, sangria, suprimento/reforço,
   ajustes, entradas/saídas, fechamento do dia, resumo.
4. **Pagamentos** — múltiplas formas e bandeiras, split, TEF (Stone/NTK), Pix.
5. **Delivery** — entregadores, taxa por área, horário, origem do pedido, iFood.
6. **Clientes e crediário** — cadastro, fiado, extrato, contas a receber.
7. **Produtos e cardápio** — categorias, imagens, tradução multi-idioma, ficha
   técnica/receita, disponibilidade, cardápio digital com temas.
8. **Estoque/inventário** — movimentação, contagem, baixa por receita,
   valorização.
9. **Fiscal** — NFC-e, SAT, cancelamento/invalidação/inutilização, tributação
   por produto.
10. **Impressão/produção (KDS)** — áreas de impressão, ordem de produção,
    cupom/conta.
11. **Retaguarda e relatórios** — dashboard, fechamento, movimentações,
    estoque, inventário.
12. **Multi-terminal e periféricos** — balança (Toledo), pinpad, gaveta,
    impressora, vários tipos de PDV.
13. **Usuários e permissões** — PIN/senha, papéis Admin/Caixa/Garçom/Gerente.

---

## 3. PDV7 — melhorias possíveis

Pontos frágeis a **não** repetir na reescrita (herde a arquitetura, não os
hábitos):

1. **Credenciais do banco em texto claro** nos `.config` de cada módulo (mesma
   senha SQL em toda instalação). → Conexão local sem credencial compartilhada;
   segredos cifrados por máquina.
2. **Senha de operador na URL** (`api/autenticacao/senha/{chave}`) — vaza em
   logs. → Autenticação por corpo + token.
3. **API Web sem autenticação/autorização** — depende só de estar em
   `localhost`. → Auth obrigatória em toda rota.
4. **`customErrors=Off` + `validateRequest=false` + `directoryBrowse=on`** no
   `Web.config` — stack trace e listagem expostos. → Erros genéricos, validação
   ligada.
5. **MD5 no fluxo de cripto/senha** — quebrável. → bcrypt/argon2.
6. **SQL concatenado** (`string.Format` em `UPDATE ... WHERE`) — risco de
   injeção. → Queries sempre parametrizadas.
7. **Componentes datados** (CefSharp/Chromium 2017, AngularJS 1.x, jQuery 3.1) —
   superfície de vulnerabilidade. → Stack atual.
8. **Secrets de integração no cliente** (PagSeven, iugu) em claro. → Cofre/env
   protegido.

**Pontos bons a preservar:** separação em camadas, isolamento de cada
integração em assembly próprio, camada fiscal reutilizando ACBr, licenciamento
por hardware + validação de relógio + auto-update, API local + apps móveis na
LAN, telemetria de uso.

---

## 4. FlashPDV hoje — o que tem e o que melhorar

### Stack e arquitetura

- **Backend:** Go 1.25, chi + GORM/PostgreSQL, JWT + RBAC, testes e2e reais
  (testcontainers), hook pre-commit.
- **Desktop:** Wails v2 (Go) + Vite/React, Tailwind + Radix, React Query, Zustand.
- **Mobile:** React Native 0.85, uniwind, MMKV, SWR.
- **Arquitetura backend:** camadas por recurso `repository → service → handler`,
  Unit of Work para transações, `ProductTransactionDecorator`, DTO desacoplado
  do model.

### Domínios já cobertos

Auth/operadores, mesas, comandas, categorias, produtos (com grupos de
modificadores/opções), pedidos (`BALCAO/MESA/COMANDA/DELIVERY` com ciclo de
status) e pagamentos (split + troco).

### Melhorias de código (prioridade alta — correção/segurança)

1. **Preço vem do cliente, não do catálogo.** `calcOrderSubtotal`/`getOrderItems`
   em `order_service.go` usam `p.Price`/`op.Price` do request. → Buscar preço no
   `productRepository`/`optionRepository` ao criar o pedido. _(risco de dinheiro)_
2. **`err.Error()` cru vai ao cliente e tudo vira 500.** → Mapa central de erro
   de domínio → HTTP; logar o técnico, devolver mensagem estável.
3. **Context key é string não-tipada** (`"user_claims"`). → `type ctxKey struct{}`
   + helper `ClaimsFrom(ctx)`.
4. **Transição de status sem máquina de estados** — `Update` sobrescreve
   `Status`; dá para voltar de `FINALIZADO` a `EM_PREPARO`. → Mapa
   `from → allowed[]` no service. (`Create` cria como `CONFIRMADO`; revisar se
   deveria ser `ABERTO`.)
5. **Bug no `List`:** o `err` do primeiro `ParseUint` é sobrescrito e param
   inválido devolve 500. → Validar cada um, responder 400.

### Melhorias estruturais

6. **Handlers de transição são copy-paste** (6 funções idênticas). → Extrair
   helper `transition(fn)` ou rota única `PATCH /order/{id}/status` + máquina de
   estados.
7. **Parse+validação de UUID repetida em ~12 lugares.** → `parseUUIDParam(r,"id")`.
8. **`validator.New()` alocado a cada request.** → Usar o `h.validator` do struct.
9. **Falta `context.Context` do request até o banco.** → Propagar `ctx` e usar
   `db.WithContext(ctx)` (timeout/cancelamento).
10. **`GORM Update` com struct parcial** ignora zero-values silenciosamente. →
    Update explícito por campo quando necessário.

### Robustez do servidor

11. **`http.ListenAndServe` sem timeouts nem graceful shutdown.** → `http.Server`
    com Read/Write/IdleTimeout + `signal.NotifyContext` + `Shutdown`.
12. **CORS `AllowedOrigins: ["*"]` com `Authorization`.** → Restringir às origens
    reais.
13. **`JWT_SECRET_KEY` lido do env por request, sem checar vazio.** → Ler na
    inicialização e falhar cedo se ausente.

### Arquitetura — decisão pendente

14. **Offline-first vs. PostgreSQL online.** O FlashPDV hoje depende de Postgres
    (docker-compose) no ar; numa lanchonete o caixa não pode parar se a internet
    cair. → Avaliar **SQLite embarcado** (loja única, binário único, backup =
    copiar arquivo) + outbox + contingência da NFC-e.
15. **Dependências "pesadas"** (OpenTelemetry, gopsutil) — conferir uso real
    num binário que se quer leve.

---

## 5. Essencial do PDV7 que precisa existir no FlashPDV

Funcionalidades que o PDV7 tem e são **obrigatórias** para o FlashPDV virar PDV
de lanchonete de verdade:

| Domínio | Por que é essencial | Esforço |
| --- | --- | --- |
| **Fluxo de caixa** (abrir/fechar, sangria, suprimento, fechamento do dia) | Operação diária não fecha sem isso; base financeira | Baixo |
| **Impressão de cozinha + conta** | A produção não roda sem comanda; mesa precisa da conta | Médio |
| **NFC-e** (via ACBr sidecar) | Requisito legal do v1; sem nota não vende | Alto |
| **Cliente mínimo para delivery** | Repetir pedido e preencher CPF na nota | Baixo |
| **Preço server-side** (hardening) | Integridade financeira antes de caixa/fiscal | Baixo |

---

## 6. MVP Lanchonete — escopo

### Entra no v1

- Núcleo de pedido já existente (balcão/mesa/comanda/delivery + adicionais +
  pagamento com split e troco).
- Hardening do core (preço server-side, mapa de erros, máquina de estados).
- **Fluxo de caixa** (abrir/fechar, sangria, suprimento, fechamento do dia).
- **Impressão** de cozinha e de conta (ESC/POS, 1 ponto de impressão).
- **NFC-e** via ACBrMonitorPLUS (sidecar), com campos fiscais no produto e
  configuração de certificado/CSC/ambiente.
- **Cliente mínimo** para delivery (nome, telefone, endereço).

### Cortado do MVP (vai para v2+)

- Estoque/inventário/valorização e ficha técnica/receita.
- Balança / venda por peso.
- Torneira de chopp, autoatendimento, totem.
- Cardápio digital com temas + multi-idioma/tradução.
- Integração iFood (v1 fica só com delivery próprio).
- TEF/pinpad real (v1 registra pagamento manual).
- Fiado / contas a receber.
- Dashboard analítico e relatórios múltiplos (v1 só o fechamento de caixa).
- SAT (só SP; v1 fica com NFC-e).
- Cortesia, desconto por item avançado, agrupamento de comandas.

### Resumo in/out

| Área | v1 MVP | Depois (v2+) |
| --- | --- | --- |
| Pedido balcão/mesa/comanda/delivery | ✅ (existe) | — |
| Produtos + adicionais | ✅ (existe) | — |
| Pagamento manual + split + troco | ✅ (existe) | TEF/pinpad real |
| Caixa (abrir/fechar/sangria) | ➕ construir | relatórios ricos |
| Impressão cozinha + conta | ➕ construir | KDS multi-estação |
| NFC-e (ACBr sidecar) | ➕ construir | SAT, mais regimes |
| Cliente p/ delivery | ➕ mínimo | fiado/CRM |
| Estoque/ficha técnica | ❌ | ✅ |
| iFood / cardápio digital | ❌ | ✅ |

---

## 7. Ordem de execução no FlashPDV

Sequência recomendada até fechar o MVP:

1. **Hardening do core** — preço server-side (§4.1), mapa de erros (§4.2),
   máquina de estados do pedido (§4.4 + §4.6). _Base íntegra antes de caixa e
   fiscal._
2. **Decidir persistência** — SQLite local vs. Postgres local (§4.14); define o
   desenho de caixa e contingência fiscal.
3. **Fluxo de caixa** — domínios `caixa` e `movimentacao_caixa` no padrão de 5
   arquivos (model → repository → service → handler → dto) + e2e. _Rápido,
   destrava a operação diária._
4. **Impressão de cozinha** — disparo ao confirmar o pedido + via da conta
   (ESC/POS). _A operação não roda sem isso._
5. **NFC-e via ACBrMonitor (sidecar)** — campos fiscais no produto, emissão no
   fechamento, cancelamento, contingência, tela de configuração. _Fase longa e
   isolada._
6. **Cliente mínimo para delivery** — cadastro simples + uso no pedido.
7. **Fechar o MVP** — teste e2e do fluxo completo: _pedido → cozinha →
   pagamento → NFC-e → fechamento de caixa_.

> Observação: por serem mudanças que tocam domínio compartilhado, ao alterar um
> cliente (backend) verifique o espelho em desktop e mobile antes de considerar
> pronto (regra do `CLAUDE.md` do projeto).
