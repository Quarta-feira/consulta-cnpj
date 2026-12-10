# Comparativo de fontes públicas de CNPJ

**Data da última revisão:** 10/12/2026 *(levantamento inicial em 24/08/2026)*  
**Escopo:** APIs gratuitas ou com acesso público sem chave que possam alimentar uma
página estática aberta por `file://` ou hospedada no GitHub Pages (`https://quarta-feira.github.io`).

## Como a comparação foi feita

Foram comparadas a documentação pública e respostas reais obtidas na revisão de
10/12/2026 (atualizando o levantamento inicial de 24/08/2026). Os testes usaram o
CNPJ numérico `00.000.000/0001-91`, o CNPJ alfanumérico `00.000.000/E08G-12` e a
origem real publicada `https://quarta-feira.github.io` para avaliar CORS, status,
cabeçalhos de limite e estrutura de campos. Somente status, cabeçalhos, nomes de
campos e metadados de atualização foram registrados; os payloads completos não
foram incorporados ao projeto.

Legenda das tabelas:

- **Sim:** documentado ou confirmado na resposta real;
- **Parcial:** existe, mas com menos detalhes ou disponibilidade condicional;
- **Não:** ausente na documentação e na resposta observada;
- **ND:** não documentado ou não confirmado.

Disponibilidade, limites, CORS e formatos podem mudar sem aviso. Esta é uma
fotografia datada, não uma garantia permanente dos provedores.

## Comparação operacional

| Fonte | Endpoint público | Autenticação | CORS para `quarta-feira.github.io` | CNPJ alfanumérico | Limite gratuito / cabeçalhos | Atualização declarada | Situação observada em 10/12/2026 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **OpenCNPJ** | `https://api.opencnpj.org/{cnpj}` | Nenhuma | `*` para numérico e alfanumérico | **Sim, HTTP 200 real** | Não documentado; sem `X-RateLimit-*` | Base Receita atualizada em `17/11/2026` (`/info`); campo `updated_at` no payload | HTTP 200; cache Cloudflare de 24 h (`max-age=86400`) |
| **Minha Receita** | `https://minhareceita.org/{cnpj}` | Nenhuma | `*` (`GET, OPTIONS`) nos dois formatos | **Sim, HTTP 200 real** | Não documentado; sem `X-RateLimit-*` e sem SLA | Dados abertos periódicos da RFB | HTTP 200 nos dois formatos; `cache-control: max-age=432000` |
| **BrasilAPI** | `https://brasilapi.com.br/api/cnpj/v1/{cnpj}` | Nenhuma | `*` nos dois formatos em respostas normais | **Sim, HTTP 200 real** | Não documentado; sem `X-RateLimit-*`; termos pedem volume semelhante ao uso humano | Endpoint declara usar Minha Receita (48 campos idênticos) | HTTP 200 nos dois formatos via Cloudflare (`max-age=0, public`), sem bloqueio `429`/`403` nesta revisão |
| **CNPJ.ws** | `https://publica.cnpj.ws/cnpj/{cnpj}` | Nenhuma | Origem refletida (`https://quarta-feira.github.io`) | **Sim, HTTP 200 real** | **3 consultas/minuto por IP** (`X-RateLimit-Limit: 3`, `Remaining`, `Reset`) | Base própria; `atualizado_em: 2026-11-14` | HTTP 200 numérico e alfanumérico; CORS e cabeçalhos de cota confirmados |
| **CNPJá pública** | `https://open.cnpja.com/office/{cnpj}` | Nenhuma | `*` para numérico e alfanumérico | **Sim, HTTP 200 real** | **5 consultas/minuto por IP**; sem `X-RateLimit-*` na resposta | `updated: 2026-12-09` (até 45 dias para ativos) | HTTP 200 nos dois formatos; uso sujeito aos termos comerciais |
| **ReceitaWS pública** | `https://receitaws.com.br/v1/cnpj/{cnpj}` | Nenhuma | **Sem `Access-Control-Allow-Origin`** para a origem publicada | **Sim, HTTP 200 real** fora do navegador | **3 consultas/minuto por IP** (`X-RateLimit-Limit: 3`, `Remaining`) | `ultima_atualizacao: 2026-12-09` (cache público) | HTTP 200 fora do navegador nos dois formatos, mas segue sem CORS para frontend estático |

## Tipos de dados retornados

| Categoria | OpenCNPJ | Minha Receita | BrasilAPI | CNPJ.ws | CNPJá pública | ReceitaWS |
| --- | --- | --- | --- | --- | --- | --- |
| Razão social e nome fantasia | Sim | Sim | Sim | Sim | Sim | Sim |
| Situação cadastral e datas | Sim | Sim | Sim | Sim | Sim | Sim |
| Matriz/filial | Sim | Sim | Sim | Sim | Sim (`head`) | Sim (`tipo`) |
| Natureza jurídica e porte | Sim | Sim | Sim | Sim, com código e descrição | Sim | Sim |
| Capital social | Sim | Sim | Sim | Sim | Sim | Sim |
| Endereço completo | Sim | Sim | Sim | Sim | Sim | Sim |
| Município com código IBGE/SIAFI | Parcial: código de município | Sim: IBGE | Sim: IBGE | Sim: IBGE e SIAFI | Parcial | Não observado |
| E-mail | Sim | Sim | Sim | Sim | Sim, lista | Sim |
| Telefones e fax | Sim, lista e indicador de fax | Sim | Sim | Sim, campos separados | Sim, lista | Sim, campo textual |
| CNAE principal | Sim, código e descrição | Sim, código e descrição | Sim, código e descrição | Sim, classificação detalhada | Sim, código e descrição | Sim, lista |
| CNAEs secundários | Sim, código e descrição | Sim, código e descrição | Sim, código e descrição | Sim, classificação detalhada | Sim, código e descrição | Sim, lista |
| QSA: nome e qualificação | Sim | Sim | Sim | Sim | Sim | Sim |
| QSA: tipo PF/PJ/estrangeiro | Sim | Sim | Sim | Sim | Sim | Não observado |
| QSA: CPF/CNPJ mascarado | Sim | Sim | Sim | Sim | Sim | Não observado |
| QSA: data de entrada | Sim | Sim | Sim | Sim | Sim | Não observado |
| QSA: faixa etária | Sim | Sim | Sim | Sim | Sim (`age`) | Não observado |
| QSA: representante legal | Sim | Sim | Sim | Sim | ND na amostra | Não observado |
| Simples Nacional e datas | Sim | Sim | Sim | Sim | Sim | Sim |
| MEI/SIMEI e datas | Sim | Sim | Sim | Sim | Sim | Sim |
| Histórico de regime tributário | Não | **Sim** | **Sim** | Não | Não | Não |
| Inscrições estaduais | Não | Não | Não | **Sim**, com UF, situação e atualização | Condicional/documentado | Não |
| SUFRAMA | Não | Não | Não | Não | **Sim**, quando existente | Não |
| Timestamp de atualização por registro | Sim (`updated_at`) + data global em `/info` | Não observado | Não observado | **Sim**, em empresa, estabelecimento, sócios e Simples | **Sim**, campo `updated` | **Sim**, `ultima_atualizacao` |
| Campos de situação especial e motivo | Sim | Sim | Sim | Sim | Parcial | Sim |

## Detalhamento por fonte

### OpenCNPJ

É a opção mais favorável para fonte primária desta aplicação:

- não exige token nem cadastro;
- confirmou CORS irrestrito e HTTP 200 para os dois formatos de CNPJ;
- entrega todos os campos usados atualmente pela interface, inclusive QSA detalhado;
- disponibiliza data global da base e arquivos para uso próprio;
- usa CDN e cache público de 24 horas.

O limite numérico divulgado por páginas de terceiros não foi considerado porque
não foi localizado de forma inequívoca na documentação oficial. Para não confundir
capacidade técnica da CDN com autorização de uso, a aplicação deve começar com uma
política local conservadora.

### Minha Receita

Possui cobertura muito próxima da BrasilAPI porque o endpoint desta última declara
usar a Minha Receita. A chamada direta elimina a camada de mitigação da BrasilAPI e
foi compatível com CORS e CNPJ alfanumérico nos testes.

É a única das opções abertas comparadas, junto da BrasilAPI que a expõe, a retornar
o histórico de `regime_tributario`. O projeto informa explicitamente que o serviço
público não possui garantia de disponibilidade; o código pode ser hospedado em
infraestrutura própria se futuramente o produto deixar de ser totalmente estático.

### BrasilAPI

Tecnicamente é uma fonte rica: empresa, contatos, CNAEs, QSA detalhado,
Simples/MEI e histórico tributário (48 campos idênticos à Minha Receita). Na
revisão de 10/12/2026 respondeu HTTP 200 nos formatos numérico e alfanumérico com
`Access-Control-Allow-Origin: *` via Cloudflare, sem os bloqueios `429`/`403`
observados em 24/08/2026.

Como a API não publica cota numérica e pode voltar a aplicar mitigação no edge sob
rajadas (frequentemente sem CORS nas respostas de bloqueio), deve continuar
protegida por cooldown e fallback.

### CNPJ.ws

Tem o menor throughput entre as fontes tecnicamente adequadas, mas seu contrato é
mais rico do que uma comparação apenas de velocidade sugere:

- inscrições estaduais com UF, estado ativo e data de atualização;
- timestamps separados para empresa, estabelecimento, QSA e Simples;
- CNAEs com seção, divisão, grupo, classe e subclasse;
- QSA detalhado e Simples/MEI.

Na revisão de 10/12/2026, passou a responder **HTTP 200 também para CNPJ
alfanumérico**, mantendo CORS refletido para `https://quarta-feira.github.io` e os
cabeçalhos `X-RateLimit-Limit: 3`, `X-RateLimit-Remaining` e `X-RateLimit-Reset`.
O adaptador local (`js/sources/cnpjws.js`) foi atualizado para aceitar os dois
formatos.

### CNPJá pública

É tecnicamente completa e possui limite documentado. A resposta real inclui empresa,
estabelecimento, endereço, contatos, CNAEs, sócios, Simples/SIMEI, atualização e
SUFRAMA quando aplicável. A documentação também declara inscrições estaduais.

A restrição é jurídica/produtiva: os termos proíbem usar a API para recriar serviços
ou produtos similares. Como este projeto oferece consulta pública de CNPJ, a fonte
não deve ser ativada sem confirmar que o uso pretendido é aceito pelo provedor.

### ReceitaWS pública

O payload cobre o núcleo cadastral, atividades, contatos, QSA simplificado,
Simples/SIMEI e data de atualização. Porém, a API pública atende apenas registros já
presentes em seu cache e não forneceu `Access-Control-Allow-Origin` para `file://`
nem para uma origem simulada do GitHub Pages. Sem backend intermediário, não é uma
fonte viável para este produto.

## Conclusões para a arquitetura

Não existe uma única fonte vencedora em todos os critérios:

- **melhor equilíbrio para fonte primária:** OpenCNPJ;
- **melhor redundância aberta e alfanumérica:** Minha Receita;
- **melhor cobertura de regime tributário:** Minha Receita/BrasilAPI;
- **melhor cobertura de inscrições estaduais e timestamps:** CNPJ.ws;
- **melhor cobertura adicional documentada:** CNPJá, condicionada aos termos;
- **incompatível com frontend estático no teste:** ReceitaWS.

Ordem recomendada para o produto:

1. OpenCNPJ;
2. BrasilAPI;
3. Minha Receita;
4. CNPJ.ws.

A proximidade entre BrasilAPI e Minha Receita é intencional: os dados são
semelhantes, mas os domínios e as camadas de entrega são diferentes. Se o edge da
BrasilAPI bloquear a requisição, a chamada direta à Minha Receita ainda pode
funcionar. A CNPJ.ws permanece por último por causa da cota, não por falta de dados.

## Fontes consultadas

Todas as páginas abaixo foram consultadas em 24/08/2026:

- [OpenCNPJ — documentação](https://opencnpj.org/)
- [OpenCNPJ — metadados da base](https://api.opencnpj.org/info)
- [Minha Receita — como usar](https://docs.minhareceita.org/como-usar/)
- [Minha Receita — dicionário de dados](https://docs.minhareceita.org/dicionario/)
- [Minha Receita — disponibilidade](https://docs.minhareceita.org/)
- [BrasilAPI — contrato OpenAPI do CNPJ](https://github.com/BrasilAPI/BrasilAPI/blob/main/pages/docs/doc/cnpj.json)
- [BrasilAPI — termos de uso](https://github.com/BrasilAPI/BrasilAPI/blob/main/README.md)
- [BrasilAPI — relato de bloqueio 429 no endpoint CNPJ](https://github.com/BrasilAPI/BrasilAPI/issues/835)
- [CNPJ.ws — API pública](https://docs.cnpj.ws/referencia-de-api/api-publica/consultando-cnpj)
- [CNPJá — API pública](https://cnpja.com/api/open)
- [CNPJá — termos de uso](https://cnpja.com/subscription/tos)
- [ReceitaWS — documentação](https://receitaws.com.br/api)

## Próxima revisão

Revisar em até 90 dias (até **10/03/2027**) ou em caso de falha recorrente em
alguma fonte. Repetir pelo menos:

- CORS com a origem publicada (`https://quarta-feira.github.io`);
- HTTP 200 numérico e alfanumérico;
- limites e cabeçalhos `Retry-After`/`X-RateLimit-*`;
- data da base e alterações no formato dos payloads (ex.: campos novos como `updated_at` e `lgpd_anonimizado` na OpenCNPJ);
- termos de uso das fontes comerciais com acesso público.
