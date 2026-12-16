# Consulta CNPJ

Aplicação web estática para consultar um ou vários CNPJs em APIs públicas, exibir dados cadastrais e quadro societário, comparar fontes e exportar os resultados em CSV. Inclui também uma calculadora local de unidades fiscais estaduais e municipais.

Sem backend, cadastro, banco de dados ou dependências de execução.

## Funcionalidades

### Consulta CNPJ (`index.html`)

- **CNPJs numéricos e alfanuméricos**, com ou sem máscara, em consulta individual ou em lote (com validação, organização da lista, remoção de duplicados e atalho `Ctrl+Enter`).
- **Fallback automático** entre OpenCNPJ, BrasilAPI, Minha Receita e CNPJ.ws, respeitando limites locais de requisição e cancelamento ativo.
- **Análise profunda e consulta complementar**, comparando todas as fontes compatíveis com atualização progressiva, priorização do CNPJ aberto e destaque de divergências.
- **Dados completos**: razão social, situação cadastral, endereço, CNAEs, Simples Nacional/MEI, quadro societário (QSA) com procedência por fonte e atalho para o comprovante oficial na Receita Federal.
- **Exportação em CSV**:
  - `empresas.csv` e `socios.csv` com a visão consolidada;
  - `auditoria-fontes.csv` com todos os valores observados por fonte (`confirmado`, `divergente` ou `exclusivo`).
- **Tema claro/escuro** com detecção automática da preferência do sistema.

#### Quando usar cada modo de consulta?

Os dois exemplos usam o CNPJ fictício `99.999.999/0001-91` e respostas simuladas.

**Consulta padrão.** Deixe **Análise profunda** desmarcada quando bastar a primeira resposta válida. Se a OpenCNPJ retornar HTTP 429 (limite de requisições), o app tenta a BrasilAPI. Neste exemplo, a BrasilAPI responde com `BAIXADA` e a consulta automática termina. Para comparar o resultado com outras fontes, clique em **Consultar outras**.

**Análise profunda.** Marque essa opção para comparar todas as fontes compatíveis. A consulta pode demorar mais. Neste cenário, a OpenCNPJ informa `ATIVA` e a BrasilAPI informa `BAIXADA`. Veja o recorte de `auditoria-fontes.csv` para a situação cadastral:

| fonte     | qualidade | campo    | valor_observado | valor_consolidado | situacao   |
| --------- | --------- | -------- | --------------- | ----------------- | ---------- |
| OpenCNPJ  | 1         | situacao | ATIVA           | ATIVA             | divergente |
| BrasilAPI | 4         | situacao | BAIXADA         | ATIVA             | divergente |

Na consulta padrão, a ordem de fallback define qual API compatível o app tenta primeiro. Na comparação, o menor número na coluna `qualidade` indica a maior prioridade. Por isso, o app adota `ATIVA` da OpenCNPJ (1). Como as fontes discordam, **as duas linhas** recebem a marca `divergente`.

Para a situação cadastral, `exclusivo` indica que só uma fonte informou o valor. Já `confirmado` indica que duas ou mais fontes retornaram valores equivalentes, sem divergência. Isso não garante que as bases sejam independentes ou que os dados estejam atualizados.

### Calculadora fiscal (`calculadora.html`)

Selecione o **estado**, a **unidade fiscal** e o **exercício**. No primeiro acesso, a calculadora abre na UFIR-RJ. Para comparar localidades, escolha **Todos os estados** e clique em **Usar unidade** no cartão desejado. A troca preserva o exercício e a quantidade. Anos marcados como **manual** exigem uma cotação e uma referência.

O navegador salva localmente o estado, a unidade fiscal, o exercício e o sentido da conversão. Se você escolheu o ano corrente, a calculadora acompanha a virada do ano mesmo quando a nova cotação ainda exige preenchimento manual. Anos anteriores permanecem fixos. A calculadora não salva quantidades, cotações manuais, referências digitadas nem resultados.

A [lista de unidades fiscais](unidades-fiscais.md) mostra os anos disponíveis, as fontes e as ressalvas sobre a série de Rio Bonito.

A conversão funciona offline nos dois sentidos e aceita vírgula decimal, como `1.250,50`. O cálculo usa inteiros `BigInt`, preserva até seis casas decimais e arredonda apenas o resultado final (metade para cima). Não inclui juros, multas, descontos ou outras regras de tributos.

## Como usar localmente

Basta abrir `index.html` (ou `calculadora.html`) diretamente no navegador. Apenas as consultas às APIs de CNPJ exigem conexão com a internet.

Se alguma API bloquear requisições vindas de `file://` por política de CORS, sirva os arquivos localmente via HTTP:

```bash
npx --yes http-server@latest . -p 8080 -c-1
```

E acesse `http://localhost:8080`.

## Fontes e limites

| Fonte         | Endpoint                                      | Prioridade              | Política local                              |
| ------------- | --------------------------------------------- | ----------------------- | ------------------------------------------- |
| OpenCNPJ      | `https://api.opencnpj.org/{cnpj}`             | Fallback 1; qualidade 1 | Intervalo de 1 s entre chamadas             |
| BrasilAPI     | `https://brasilapi.com.br/api/cnpj/v1/{cnpj}` | Fallback 2; qualidade 4 | Heurística conservadora (~10/min; 6,7 s)    |
| Minha Receita | `https://minhareceita.org/{cnpj}`             | Fallback 3; qualidade 3 | Intervalo de 1 s entre chamadas             |
| CNPJ.ws       | `https://publica.cnpj.ws/cnpj/{cnpj}`         | Fallback 4; qualidade 2 | Limite documentado de 3/min (~22,2 s)       |

Respostas `429` ou falhas de transporte suspendem temporariamente a fonte e acionam o fallback. APIs públicas podem alterar disponibilidade, CORS, formato e limites sem aviso; a aplicação não é afiliada à Receita Federal.

Para detalhes técnicos sobre cobertura de campos e CORS das fontes avaliadas, veja [`comparativo-fontes.md`](comparativo-fontes.md).

## Testes

Com Node.js 20 ou superior, prepare o ambiente uma vez.

```bash
npm ci
npx playwright install chromium --only-shell
```

Execute os testes unitários, a verificação de privacidade e os testes de interface.

```bash
npm test
```

Para executar só os testes de interface, use `npm run test:e2e`. O Playwright executa quatro cenários em 11 resoluções no Chromium e salva as capturas em `output/playwright/`.

Consulte o [guia de testes do Playwright](e2e/README.md) para escolher uma resolução, entender as verificações e investigar falhas.

## Privacidade

As consultas são feitas diretamente do navegador para as APIs públicas. Não há servidor próprio nem armazenamento remoto. Como os resultados podem conter nomes de sócios pessoas físicas, compartilhe exportações com responsabilidade e conforme a legislação aplicável.

## Licença

Distribuído sob a licença MIT. Veja [`LICENSE`](LICENSE) para mais detalhes.
