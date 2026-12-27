# Testes de interface com Playwright

A [suíte de responsividade](responsivo.spec.ts) testa a consulta de CNPJ e a calculadora fiscal. Uma execução completa combina quatro cenários com 11 resoluções, totalizando **44 testes**.

## Como executar

Siga o [preparo do ambiente](../README.md#testes) e execute os comandos na raiz do repositório. Não é preciso iniciar um servidor.

| Objetivo                                                              | Comando                                                           |
| --------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Rodar os testes unitários, a verificação de privacidade e a interface | `npm test`                                                        |
| Rodar só a interface                                                  | `npm run test:e2e`                                                |
| Listar os testes sem abrir o navegador                                | `npm run test:e2e -- --list`                                      |
| Rodar os quatro cenários em uma resolução                             | `npm run test:e2e -- --project=320x568`                           |
| Reproduzir apenas a conversão fiscal nessa resolução                  | `npm run test:e2e -- --project=320x568 --grep "conversão fiscal"` |

A [configuração](../playwright.config.ts) usa Chromium sem janela, até três processos em paralelo e limite de cinco segundos por ação. Cada cenário começa na página de consulta com preferência pelo tema claro.

## Cenários e resultados esperados

| Cenário                 | O que o teste verifica                                                                                                                                                                                                     |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Revisão da entrada      | Ao receber um CNPJ válido e uma entrada inválida, a página pede uma revisão. Organizar aplica a máscara ao CNPJ e preserva a entrada inválida em outra linha. O teste marca a opção de análise profunda.                   |
| Controles do formulário | Recolher oculta o campo e reabrir o torna visível. Limpar apaga o texto e o aviso de validação. Carregar exemplos volta a preencher o campo.                                                                               |
| Consulta e exportação   | A empresa fictícia aparece na tabela. Os detalhes e a seção de sócios abrem. O navegador inicia o download com o nome sugerido `empresas.csv`.                                                                             |
| Tema e conversão fiscal | O tema escuro permanece ativo ao navegar para a calculadora. Com UFIR-RJ de 2025, `1,2,3` gera um aviso e desabilita a cópia. Ao informar `100,00`, o resultado visível é `R$ 475,08` e o botão de copiar fica habilitado. |

`FakeSite` intercepta as requisições do navegador. A origem `https://example.com` serve os arquivos locais do projeto. A consulta à OpenCNPJ recebe uma empresa fictícia sem sócios. As demais requisições são bloqueadas.

A suíte não verifica a disponibilidade das APIs, a execução da análise profunda, o conteúdo do CSV nem a área de transferência.

## Resoluções e layout

Cada resolução é um projeto do Playwright. Use o identificador exato com `--project`.

| Cobertura                                | Projetos                            |
| ---------------------------------------- | ----------------------------------- |
| Telas estreitas                          | `320x568`, `390x844`                |
| Mudança de layout em 480 px              | `480x800`, `481x800`                |
| Mudança de layout em 720 px              | `720x1024`, `721x1024`              |
| Mudança de layout em 850 px, em paisagem | `850x390`, `851x390`                |
| Telas maiores                            | `1024x768`, `1366x768`, `1920x1080` |

As dimensões definem a área visível do navegador em pixels CSS. A suíte não emula toque nem dispositivos físicos.

O teste verifica o layout ao abrir a consulta, após carregar exemplos, ao expandir os resultados e após cada tentativa de conversão. Nesses momentos, ele procura:

- rolagem horizontal da página inteira;
- sobreposição ou saída pelas laterais da tela entre botões, campos, seletores, links de navegação e do repositório, títulos de seção e resultados visíveis;
- conteúdo cortado horizontalmente nos botões e links monitorados.

Os elementos dentro de `.table-shell` ficam fora da verificação geométrica porque as tabelas têm rolagem própria. O teste também verifica a visibilidade do botão de tema e do link do repositório e simula o clique nesse link sem navegar. Ao fim de cada cenário, verifica se houve erros JavaScript não tratados.

## Capturas e diagnóstico de falhas

Uma execução bem-sucedida gera **44 PNGs** em `output/playwright/`. As capturas mostram a página inteira com animações desativadas. A comparação visual é manual.

| Exemplo de arquivo                | Momento da captura                                |
| --------------------------------- | ------------------------------------------------- |
| `320x568-consulta-inicial.png`    | Antes de preencher a entrada                      |
| `320x568-consulta-preenchida.png` | Com o CNPJ preenchido, antes de consultar         |
| `320x568-consulta-resultado.png`  | Com detalhes da empresa e seção de sócios abertos |
| `320x568-calculadora.png`         | Após a conversão válida no tema escuro            |

Se um teste falhar, consulte a mensagem no terminal e a captura adicional em `test-results/`. Use o nome do projeto e parte do título do teste para repetir o caso com `--project` e `--grep`. Em falhas de layout, a lista exibida identifica a página ou os elementos afetados pelo ID ou por um trecho do HTML.

Cada execução sobrescreve apenas as capturas das etapas alcançadas. Após uma falha ou execução parcial, os demais PNGs podem ser de uma execução anterior.

O Git ignora as capturas. O [GitHub Actions](../.github/workflows/ci.yml) executa `npm test` com Node.js 20 e 22 e define `SKIP_STAGE_SCREENSHOTS=1` para dispensar as capturas manuais. A captura automática em caso de falha continua ativa. O fluxo não publica os PNGs como artefatos. Para inspecioná-los, reproduza o caso localmente.
