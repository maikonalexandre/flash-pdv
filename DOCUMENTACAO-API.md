# Documentação da API (swaggo + Scalar)

Plano para quando formos documentar a API do backend. Ainda não implementado.

## Decisão

- **Especificação:** gerada pelo [swaggo/swag](https://github.com/swaggo/swag) a partir de comentários nos handlers. Mantém o padrão handler → service → repository e reaproveita os DTOs de `src/dto` como schemas.
- **Interface:** [Scalar](https://github.com/scalar/scalar), carregado por uma página HTML simples que aponta para a especificação gerada.
- A versão estável do swag gera Swagger 2.0. O Scalar lê esse formato sem problema; não precisamos de OpenAPI 3 por enquanto.

## Passo a passo

- [ ] Instalar a CLI: `go install github.com/swaggo/swag/cmd/swag@latest`.
- [ ] Criar `backend/.swaggo` para o `uuid.UUID` aparecer como string (sem isso, o swag mostra um array de 16 números):
  ```
  replace github.com/google/uuid.UUID string
  ```
- [ ] Adicionar as anotações gerais acima de `func main()` em `backend/main.go`:
  ```go
  // @title                       FlashPDV API
  // @version                     1.0
  // @description                 API do FlashPDV. Valores monetários em centavos (uint).
  // @BasePath                    /api
  // @securityDefinitions.apikey  BearerAuth
  // @in                          header
  // @name                        Authorization
  // @description                 Use "Bearer <token>" (token retornado pelo login).
  ```
- [ ] Anotar cada handler de `backend/src/handler/` (lista completa na seção [Rotas a anotar](#rotas-a-anotar)). Modelo:
  ```go
  // Create godoc
  // @Summary   Cria um pedido
  // @Tags      order
  // @Accept    json
  // @Produce   json
  // @Security  BearerAuth
  // @Param     body body     dto.CreateOrderInput true "Dados do pedido"
  // @Success   201  {object} APIResponse{data=dto.OrderOutput}
  // @Failure   400  {object} APIError
  // @Failure   500  {object} APIError
  // @Router    /order [post]
  ```
  - Envelope de resposta: `APIResponse{data=dto.X}` para objeto e `APIResponse{data=[]dto.X}` para lista.
  - Rotas sem corpo de resposta: `@Success 201` / `@Success 204` sem `{object}`.
  - Parâmetros de rota: `@Param id path string true "ID (uuid)"`. Query: `@Param status query string false "Status separados por vírgula"`.
- [ ] Gerar a especificação: `cd backend && swag init -g main.go -o docs`. O comando cria `backend/docs/` com `docs.go`, `swagger.json` e `swagger.yaml`.
- [ ] Servir a documentação com duas rotas públicas em `main.go`, fora do grupo `/api` e do `AuthMiddleware`:
  - `GET /docs/openapi.json` → `docs.SwaggerInfo.ReadDoc()` (do pacote gerado `flash-pdv/docs`), com `Content-Type: application/json`.
  - `GET /docs` → página HTML do Scalar:
    ```html
    <!doctype html>
    <html>
    <head><meta charset="utf-8" /><title>FlashPDV API</title></head>
    <body>
      <script id="api-reference" data-url="/docs/openapi.json"></script>
      <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
    </body>
    </html>
    ```
  - Fixar a versão do pacote na URL do CDN para o visual não mudar sozinho. O tema e outras opções vão em `data-configuration` (ver a documentação do Scalar).
- [ ] Decidir se `/docs` fica exposto em produção. Sugestão: registrar as rotas só quando `DOCS_ENABLED=true` no `.env`.
- [ ] Adicionar `swag init -g main.go -o docs` ao `lefthook.yml`, antes do `go fmt`, para a especificação não ficar desatualizada. O hook já termina com `git add .`, então os arquivos gerados entram no commit.
- [ ] Atualizar o `CLAUDE.md`: novo handler deve vir com anotações do swag, e o comando de geração entra em "Common commands".

## Rotas a anotar

Respostas comuns a todas as rotas autenticadas: `401` (token ausente ou inválido) e `500`. Nas rotas de admin, também `403`.

### Públicas

| Método | Rota | Handler | Entrada | Sucesso | Erros |
|---|---|---|---|---|---|
| POST | `/auth/login` | `AuthHandler.Login` | `dto.LoginInput` | 200 `APIResponse{data=dto.LoginOutput}` | 400, 401 |

### Admin (`CheckRole("ADMIN")`)

| Método | Rota | Handler | Entrada | Sucesso | Erros |
|---|---|---|---|---|---|
| POST | `/table` | `TableHandler.Create` | `dto.CreateTableInput` | 201 | 400, 409 |
| POST | `/table/batch` | `TableHandler.CreateBatch` | `dto.CreateTablesBatchInput` | 201 | 400, 409 |
| DELETE | `/table/{id}` | `TableHandler.Delete` | path `id` (uuid) | 204 | 400, 404, 409 |
| POST | `/command` | `CommandHandler.Create` | `dto.CreateCommandInput` | 201 | 400, 409 |
| POST | `/command/batch` | `CommandHandler.CreateBatch` | `dto.CreateCommandsBatchInput` | 201 | 400, 409 |
| DELETE | `/command/{id}` | `CommandHandler.Delete` | path `id` (uuid) | 204 | 400, 404, 409 |
| POST | `/category` | `CategoryHandler.Create` | `dto.CreateCategoryInput` | 201 | 400, 409 |
| DELETE | `/category/{id}` | `CategoryHandler.Delete` | path `id` (uuid) | 204 | 400, 404 |
| POST | `/option-category` | `OptionCategoryHandler.Create` | `dto.CreateOptionCategoryInput` | 201 | 400, 409 |
| DELETE | `/option-category/{id}` | `OptionCategoryHandler.Delete` | path `id` (uuid) | 204 | 400, 404, 409 (tem opções) |
| GET | `/operator` | `OperatorHandler.FindAll` | — | 200 `APIResponse{data=[]dto.OperatorOutput}` | — |
| POST | `/operator` | `OperatorHandler.Create` | `dto.CreateOperatorInput` | 201 | 400, 409 |
| DELETE | `/operator/{id}` | `OperatorHandler.Delete` | path `id` (uuid) | 204 | 400, 404 |

### Autenticadas

| Método | Rota | Handler | Entrada | Sucesso | Erros |
|---|---|---|---|---|---|
| GET | `/table` | `TableHandler.FindAll` | — | 200 `APIResponse{data=[]dto.TableOutput}` | — |
| GET | `/table/{number}` | `TableHandler.GetTableByNumber` | path `number` | 200 `APIResponse{data=dto.TableOutput}` | 400, 404 |
| GET | `/command` | `CommandHandler.FindAll` | — | 200 `APIResponse{data=[]dto.CommandOutput}` | — |
| GET | `/command/{number}` | `CommandHandler.GetCommandByNumber` | path `number` | 200 `APIResponse{data=dto.CommandOutput}` | 400, 404 |
| GET | `/categories` | `CategoryHandler.FindAll` | — | 200 `APIResponse{data=[]dto.CategoryOutput}` | — |
| GET | `/option-categories` | `OptionCategoryHandler.FindAll` | — | 200 `APIResponse{data=[]dto.OptionCategoryOutput}` | — |
| POST | `/order` | `OrderHandler.Create` | `dto.CreateOrderInput` | 201 `APIResponse{data=dto.OrderOutput}` | 400, 409 |
| GET | `/order/list` | `OrderHandler.List` | query `table_number`, `command_number`, `status` (vírgula), `type` | 200 `APIResponse{data=[]dto.OrderOutput}` | — |
| GET | `/order/{id}` | `OrderHandler.GetById` | path `id` (uuid) | 200 `APIResponse{data=dto.OrderOutput}` | 400, 404 |
| PATCH | `/order/{id}/delivery-info` | `OrderHandler.UpdateDeliveryInfo` | `dto.UpdateOrderDeliveryInfoInput` | 204 | 400, 404 |
| PATCH | `/order/{id}/approve` | `OrderHandler.Approve` | path `id` | 200 | 400, 404 |
| PATCH | `/order/{id}/working` | `OrderHandler.Working` | path `id` | 200 | 400, 404 |
| PATCH | `/order/{id}/ready` | `OrderHandler.Ready` | path `id` | 200 | 400, 404 |
| PATCH | `/order/{id}/delivery` | `OrderHandler.OutForDelivery` | path `id` | 200 | 400, 404 |
| PATCH | `/order/{id}/completed` | `OrderHandler.Completed` | path `id` | 200 | 400, 404 |
| PATCH | `/order/{id}/canceled` | `OrderHandler.Canceled` | path `id` | 200 | 400, 404 |
| POST | `/order/{id}/add/products` | `OrderHandler.AddProducts` | `dto.AddOrderProduct` | 201 | 400, 404 |
| DELETE | `/order/{id}/products/{itemId}` | `OrderHandler.RemoveProduct` | path `id`, `itemId` | 204 | 400, 404 |
| PATCH | `/order/{id}/close` | `OrderHandler.Close` | `dto.CloseOrderInput` | 200 `APIResponse{data=dto.OrderOutput}` | 400, 404, 409 |
| POST | `/product` | `ProductHandler.Create` | `dto.CreateProductInput` | 201 | 400 |
| PUT | `/product/{id}` | `ProductHandler.Update` | `dto.UpdateProductInput` | 204 | 400, 404 |
| DELETE | `/product/{id}` | `ProductHandler.Delete` | path `id` (uuid) | 204 | 400, 404 |
| GET | `/product/list` | `ProductHandler.List` | query `name`, `category_id` | 200 `APIResponse{data=[]dto.ProductOutput}` | — |
| POST | `/option` | `OptionHandler.Create` | `dto.CreateOptionInput` | 201 `APIResponse{data=dto.OptionOutput}` | 400, 409 |
| PUT | `/option/{id}` | `OptionHandler.Update` | `dto.UpdateOptionInput` | 204 | 400, 404, 409 |
| DELETE | `/option/{id}` | `OptionHandler.Delete` | path `id` (uuid) | 204 | 400, 404, 409 (em uso) |
| GET | `/option/list` | `OptionHandler.List` | query `name`, `category_id` | 200 `APIResponse{data=[]dto.OptionOutput}` | — |

Tags sugeridas: `auth`, `table`, `command`, `category`, `operator`, `order`, `product`, `option`.

## Cuidados

- **Opções vêm do cadastro de opções.** Os grupos do produto recebem `option_ids`, e o preço de cada opção é o do cadastro: mudar uma opção muda todos os produtos que a usam. Uma opção aparece em só um grupo por produto. Documentar isso em `POST /product` e `PUT /product/{id}`.
- **Preços vêm do cadastro.** No pedido, o cliente envia só `id`, `amount`, `notes` e os `id` das opções; nome, descrição e preços são lidos do produto. Deixar isso claro na descrição de `POST /order` e `POST /order/{id}/add/products`, junto com os 409 (mesa/comanda já tem pedido ativo).
- **Valores monetários em centavos.** Deixar isso explícito na descrição geral e, se possível, com `example` nos campos (`example:"3700"`).
- **Campos obrigatórios e enums.** O swag lê `validate:"required"` dos DTOs para marcar campos obrigatórios. Conferir se o `oneof=...` também vira enum na especificação gerada; se não virar, adicionar a tag `enums:"DELIVERY,MESA,BALCAO,COMANDA"` nos campos `type`, `status`, `priority`, `method` e `role`.
- **`go:embed` não é necessário.** O `docs.go` gerado já expõe a especificação em `docs.SwaggerInfo.ReadDoc()`.
- **CDN.** A página do Scalar depende de internet para carregar o JS. Se a documentação precisar funcionar offline (rede local da loja), baixar o bundle e servir junto com o HTML.

## Pendências que afetam a documentação

Itens de `PENDENCIAS-BACKEND.md` que fazem a documentação divergir do comportamento real. Corrigir antes ou documentar como está:

- **Erros em texto puro:** `AuthMiddleware`, `CheckRole` e o `Login` respondem com `http.Error`, não com `APIError`. Os `401` e `403` não seguirão o schema documentado.
- **Rota `completed`:** finaliza sem pagamento; decidir se ela fica antes de documentar.
