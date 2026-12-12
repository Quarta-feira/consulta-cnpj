# Consulta CNPJ

Aplicação web estática para consultar um ou vários CNPJs em APIs públicas, exibir dados cadastrais e quadro societário, comparar fontes e exportar os resultados em CSV. Inclui também uma calculadora local de unidades fiscais do Rio de Janeiro.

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

Funciona 100% offline e converte unidades fiscais para reais ou reais para unidades (vírgula decimal, como `1.250,50`). Os cálculos usam inteiros `BigInt` preservando até seis casas decimais e arredondam apenas o resultado final (metade para cima).

| Base            | Localidade               | Exercícios cadastrados         |
| --------------- | ------------------------ | ------------------------------ |
| UFIR-RJ         | Estado do Rio de Janeiro | 2024, 2025, 2026               |
| UFIR-RB / UFIRB | Rio Bonito               | 2000 a 2025, 2027; 2026 manual |
| UFIMA           | Maricá                   | 2024, 2025, 2026, 2027         |
| UFIR-Q          | Queimados                | 2026                           |

- As referências de cada valor ficam em `js/fiscal-catalog.js` e aparecem na interface (exercícios sem cotação ou bases personalizadas permitem informar valor e referência manualmente).
- A conversão não substitui o cálculo completo de tributos nem inclui multas, juros ou descontos.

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

Requer Node.js 20 ou superior (usa apenas `node:test`, sem instalar dependências):

```bash
npm test
```

## Privacidade

As consultas são feitas diretamente do navegador para as APIs públicas. Não há servidor próprio nem armazenamento remoto. Como os resultados podem conter nomes de sócios pessoas físicas, compartilhe exportações com responsabilidade e conforme a legislação aplicável.

## Licença

Distribuído sob a licença MIT. Veja [`LICENSE`](LICENSE) para mais detalhes.
