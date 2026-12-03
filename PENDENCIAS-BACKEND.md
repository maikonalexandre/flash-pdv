# Pendências do backend para revisar

Pontos levantados durante a revisão da cobertura de testes e a auditoria de fragilidades do backend (2026-10-08). Cada item depende de uma decisão de regra de negócio antes de ser corrigido e coberto por teste.

## Pedidos

### Totais calculados fora da transação (condição de corrida)
- **Onde:** `order_service.go` (`AddProduct`, `RemoveProduct`, `Close`) e `order_repository.go` (`AddProduct`, `RemoveItem`, `Close`).
- **Problema:** o service lê o pedido, calcula o novo subtotal em memória e o repositório grava o valor absoluto depois. Se dois terminais adicionam itens na mesma mesa ao mesmo tempo, um sobrescreve o subtotal do outro: os itens ficam no banco, mas o total não inclui todos. No `Close`, o `UPDATE` não filtra por status, então dois fechamentos simultâneos gravam pagamentos duplicados, e um item adicionado entre a leitura e o fechamento fica fora do valor pago. O mesmo vale para a regra de um pedido ativo por mesa/comanda: dois terminais abrindo a mesma mesa no mesmo instante passam pela checagem antes de qualquer um gravar.
- **Decidir:** mover leitura e cálculo para dentro da transação do repositório (`SELECT ... FOR UPDATE` ou recalcular o subtotal com `SUM` dos itens) e, no `Close`, condicionar o update a `status NOT IN ('FINALIZADO','CANCELADO')`, abortando se `RowsAffected == 0`. Para mesa/comanda, um índice único parcial no banco (`table_number` onde o status é ativo) fecharia a brecha.

### Desconto e taxa de serviço livres e fixos
- **Onde:** `CreateOrderInput.Discount`/`ServiceTax`/`DeliveryTax` e `order_service.go`, `Create`.
- **Problema:** qualquer operador (não só admin) define desconto e taxa de serviço com qualquer valor, e eles só podem ser informados na criação do pedido. A taxa de serviço é um valor fixo, não um percentual: numa mesa aberta vazia, com itens lançados depois, a taxa nunca acompanha o consumo. `DeliveryTax` só é gravado em `DELIVERY`, mas `Discount` e `ServiceTax` são aceitos em qualquer tipo.
- **Decidir:** se a taxa de serviço é percentual e recalculada a cada alteração, se precisa de endpoint para aplicar desconto/taxa depois da abertura e se desconto exige admin ou tem limite.

### Cancelamento não registra quando, por quê nem quem
- **Onde:** `order_service.go`, `Canceled`; campos `CancelledAt` e `CancelledReason` em `order_model.go`.
- **Problema:** os campos existem, mas nunca são preenchidos, e o endpoint não recebe motivo. Também não há registro de qual operador cancelou, fechou ou removeu um item, só de quem criou (`OperatorID`).
- **Decidir:** exigir motivo no cancelamento, preencher `CancelledAt` e se as ações sensíveis devem guardar o operador que as executou.

### Mudança de status em pedido fechado
- **Onde:** `Approve`, `Working`, `Ready`, `OutForDelivery`, `Completed` e `Canceled` em `order_service.go`.
- **Problema:** nenhum deles chama `isOrderClosed`. Um pedido `FINALIZADO` com pagamentos pode voltar para `CONFIRMADO` ou ser cancelado.
- **Decidir:** quais transições são permitidas a partir de cada status (máquina de estados) e o que fazer com transições inválidas.
- **Já decidido:** `ABERTO` fica reservado aos pedidos de delivery vindos de integrações, que precisam ser confirmados pelo usuário (`approve`). Pedidos criados no PDV continuam nascendo `CONFIRMADO`.

### `Completed` finaliza o pedido sem pagamento
- **Onde:** `order_service.go`, `Completed`.
- **Problema:** grava `FINALIZADO` direto, sem passar pelas validações de pagamento do `Close`.
- **Decidir:** se a rota `PATCH /order/{id}/completed` deve existir, exigir pagamento ou ser removida em favor do `close`.

### `UpdateDeliveryInfo` não consegue apagar campos opcionais
- **Onde:** `order_service.go`, `UpdateDeliveryInfo` (usa `repo.Update`, que chama `Updates` com struct).
- **Problema:** o GORM ignora campos com valor zero ao atualizar com struct. Enviar `delivery_address_reference: ""` ou `client_cpf: ""` mantém o valor antigo, então não dá pra limpar referência, cidade, estado, CEP ou CPF.
- **Decidir:** atualizar com `Select` dos campos de entrega ou com `map`.

## Produtos

### Categoria obrigatória na criação de produto
- **Onde:** `backend/src/dto/product_dto.go` (`CategoryIDs` sem `validate`) e o teste `should fail when category is missing` em `product_e2e_test.go`.
- **Problema:** o teste devolve 400 só porque o payload também está sem `Price`, e não por falta de categoria. O teste passa pelo motivo errado.
- **Decidir:** se categoria é obrigatória. Se for, adicionar `validate:"required,min=1"`. Se não for, corrigir ou remover o teste.

### Listagem de produtos não devolve o ID do grupo de modificadores
- **Onde:** `backend/src/service/product_service.go`, `List`.
- **Problema:** `ModifiersGroupOutput.ID` existe no DTO, mas nunca é preenchido, e a resposta sempre traz o UUID zerado.
- **Decidir:** se os clientes precisam do ID do grupo (por exemplo, para editar modificadores). Se sim, preencher.

### Rotas de produto sem restrição de admin
- **Onde:** `backend/main.go`, `POST /product` e `DELETE /product/{id}` ficam fora do grupo `CheckRole("ADMIN")`.
- **Problema:** qualquer operador cria e exclui produtos, ao contrário de mesas, comandas e categorias, que exigem admin.
- **Decidir:** se é intencional; se não, mover para o grupo admin. Aproveitar para definir quais ações de pedido (cancelar, remover item, dar desconto) também exigem admin.

### Preço e adicional gratuitos são rejeitados
- **Onde:** `validate:"required"` em `CreateProductInput.Price` e `Options.Price` (`modifiers_group_dto.go`).
- **Problema:** em campos `uint`, `required` recusa o valor 0. Não dá pra cadastrar produto de cortesia nem adicional gratuito ("sem cebola", "ponto da carne").
- **Decidir:** quais preços podem ser zero; nesses campos, trocar `required` por outra validação.

### Grupo de modificadores sem validação de consistência
- **Onde:** `CreateModifiersGroupInput` em `modifiers_group_dto.go`.
- **Problema:** `type` não tem `oneof=UNICO MULTIPLO`, então um valor inválido só é barrado pela check constraint do banco e volta 500. `min_selections` pode ser maior que `max_selections`, grupo `UNICO` pode ter máximo maior que 1 e `options` aceita lista vazia. Como o pedido valida as escolhas por `min_selections ≤ escolhidas ≤ max_selections` (o `type` não é usado, igual aos apps), um grupo cadastrado assim fica impossível de pedir.
- **Decidir:** as regras de consistência do grupo e validá-las no DTO ou no service.

### Categorias inexistentes são ignoradas em silêncio
- **Onde:** `product_service.go`, `Create` (`FindManyByIds`).
- **Problema:** se algum `category_ids` não existir, o produto é criado só com as categorias encontradas, sem erro.
- **Decidir:** devolver 400 quando a quantidade de categorias encontradas for diferente da enviada.

## Autenticação e operadores

### Login com PIN de 4 dígitos sem limite de tentativas
- **Onde:** `auth_service.go`, `Login`; `dto/auth_dto.go`; `config/db.go`, `Seed`.
- **Problema:** são 10.000 combinações por login, sem bloqueio nem limite de tentativas. O admin criado pelo seed é `admin`/`0000` e nada obriga a trocar o PIN. O `len=4` também aceita letras.
- **Decidir:** rate limit ou bloqueio por login, troca obrigatória do PIN padrão e se o PIN deve ser só numérico.

### Token continua válido depois que o operador muda
- **Onde:** `middleware/auth.go` e `utils/jwt.go` (validade de 30 dias).
- **Problema:** o middleware confia só no token. Um operador excluído ou que deixou de ser ADMIN mantém o acesso, inclusive de admin, por até 30 dias. O campo `Operator.Active` existe, mas não é usado em nenhum lugar.
- **Decidir:** reduzir a validade, conferir o operador no banco (ativo e role atual) a cada requisição ou ter revogação; usar `Active` para desativar em vez de excluir.

### Operador: role sem validação e risco de recriar o admin padrão
- **Onde:** `CreateOperatorInput.Role`, `operator_handler.go` (`Delete`) e `config/db.go` (`Seed`).
- **Problema:** `role` não tem `oneof=PADRAO ADMIN`, então um valor inválido vira 500 pela check constraint. Nada impede excluir o último admin (inclusive a si mesmo); no próximo start o `Seed` recria `admin`/`0000`, e se já existir um operador comum com login `admin`, o seed falha e o servidor não sobe.
- **Decidir:** validar a role, impedir a exclusão do último admin e revisar o comportamento do seed.

## Geral

### Exclusão é física, apesar do `DeletedAt`
- **Onde:** `model/base_model.go` (`DeletedAt *time.Time`) e os `Delete` dos repositórios.
- **Problema:** o soft delete do GORM só funciona com o tipo `gorm.DeletedAt`; com `*time.Time`, todo `Delete` apaga a linha de verdade. Produto excluído vira `product_id = NULL` nos itens de pedido, e excluir um operador que tem pedidos falha pelo `RESTRICT` da FK e volta 500.
- **Decidir:** usar soft delete (trocar para `gorm.DeletedAt` e rever os índices `unique` de número de mesa/comanda, login e nome de categoria, que continuariam ocupados por registros excluídos) ou manter a exclusão física e remover a coluna.

### Respostas de erro fora do formato padrão
- **Onde:** `middleware/auth.go`, `middleware/role.go` e `auth_handler.go`.
- **Problema:** usam `http.Error` (texto puro) em vez de `respondWithError` (JSON `{success, error}`). No `Login` com JSON inválido, o handler chama `http.Error` e `respondWithError` em sequência, o que gera um corpo misturado e um `WriteHeader` duplicado.
- **Decidir:** padronizar em JSON, já que os clientes leem o campo `error`.

### Filtros de listagem com parse frágil
- **Onde:** `order_handler.go` (`List`) e `product_handler.go` (`List`).
- **Problema:** na listagem de pedidos, o erro de `table_number` é sobrescrito pelo de `command_number`, então `?table_number=abc` é ignorado e devolve todos os pedidos; quando o erro aparece, volta 500 em vez de 400. Os valores de `status` e `type` não são validados. Em produtos, um `category_id` que não é UUID chega ao Postgres e vira 500.
- **Decidir:** validar os parâmetros e devolver 400.

### Logs de debug esquecidos
- **Onde:** `order_repository.go` (`.Debug()` em `List` e `fmt.Printf` em `Update`), `product_service.go` (`fmt.Printf` em `Create`), `table_handler.go` e `command_handler.go` (`fmt.Println`).
- **Problema:** o `.Debug()` imprime o SQL de toda listagem de pedidos, com CPF e telefone de clientes, e polui o log.
- **Decidir:** remover ou trocar por log estruturado.

## Estrutura de testes

### As rotas do `main.go` não são testadas
- **Problema:** cada teste e2e monta seu próprio router com os paths escritos à mão, então erros de rota ou de middleware no `main.go` passam despercebidos. Exemplo: o teste de categoria usa `GET /api/category`, mas a rota real é `GET /api/categories`.
- **Decidir:** extrair a montagem das rotas para uma função (ex.: `NewRouter(db)`) usada pelo `main.go` e pelos testes. Isso muda um padrão do projeto.
