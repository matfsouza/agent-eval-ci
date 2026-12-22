<a href="https://matfsouza.github.io/agent-eval-ci/"><img alt="Seu agente de IA piorou? Uma taxa de acerto desenhada como uma duna de caracteres ASCII sob um céu noturno: pequenas oscilações são normais, depois ela desaba, o que é uma queda de verdade." src="docs/images/banner-pt.gif" width="100%"></a>

<p align="center">
  <a href="https://matfsouza.github.io/agent-eval-ci/"><b>Testar o demo</b></a> ·
  <a href="https://matfsouza.github.io/agent-eval-ci/report.html">Relatório de exemplo</a> ·
  <a href="docs/guide.md">Guia (em inglês)</a> ·
  <a href="README.md">English</a>
</p>

<p align="center"><img alt="Ícone do agent-eval-ci: uma montanha de caracteres ASCII que cai do azul para o vermelho" src="docs/images/icon.png" width="112"></p>

# agent-eval-ci

**Testes automáticos que dizem se uma mudança piorou a sua IA, antes de ela chegar aos usuários.**

## O problema

Imagine uma loja com uma IA que responde pedidos de reembolso. Alguém reescreve as instruções dela ou troca por um modelo mais barato. Ela ainda segue as regras ou começou a reembolsar fraude?

Testar na mão não resolve. A IA pode acertar uma pergunta agora e errar a mesma pergunta um minuto depois. Uma resposta boa prova pouco, e uma resposta ruim pode ser azar.

## Como funciona

<img alt="Três passos. Pergunta muitas vezes: dez traços altos, cada um é uma resposta certa. Compara com antes: a IA acertava as dez e agora erra seis. Separa azar de problema: um erro passa, seis erros são bloqueados." src="docs/images/how-pt.png" width="100%">

1. **Você descreve como é uma boa resposta**, em um arquivo de texto curto.
2. **Ele pergunta a mesma coisa para a IA muitas vezes** e conta quantas respostas estão certas.
3. **Ele compara com a última versão aprovada.** Um erro a mais pode ser azar, e a mudança passa. Uma queda grande demais para ser azar bloqueia a mudança.

Algumas situações, como identificar fraude, podem ser marcadas como críticas. Nelas, um único erro já bloqueia.

## Veja funcionando

O [demo](https://matfsouza.github.io/agent-eval-ci/) roda no navegador, sem instalar nada e sem cadastro. Escolha o que aconteceu com a IA da loja, rode 80 testes e veja o resultado.

<a href="https://matfsouza.github.io/agent-eval-ci/#try"><img alt="O demo depois que a IA esqueceu as regras: mudança bloqueada, a IA piorou em 2 de 6 situações, e uma duna que afunda onde as respostas estavam erradas" src="docs/images/demo-pt.png" width="100%"></a>

Para o demo ser grátis, um conjunto de regras simples faz o papel da IA. Os testes, a estatística e o veredito são o código de verdade do projeto.

## O que você recebe

Cada execução gera um [relatório](https://matfsouza.github.io/agent-eval-ci/report.html) que mostra o que piorou, quanto piorou e o que a IA fez em cada resposta errada. No GitHub, um resumo também aparece como comentário no pull request.

## Já em uso

O [AP Autopilot](https://github.com/matfsouza/ap-autopilot), um sistema de contas a pagar que lê notas fiscais com IA, roda o agent-eval-ci em todo pull request. Os cenários de fraude são críticos: se uma nota ruim passar, a mudança é bloqueada.

## Por dentro

- **TypeScript de ponta a ponta**: uma ferramenta de linha de comando, uma GitHub Action e uma biblioteca com o mesmo motor, que também roda no demo.
- **Estatística em vez de achismo**: intervalo de Wilson e teste z de duas proporções decidem o que é uma queda de verdade.
- **Funciona com qualquer agente**: uma função local ou um endereço HTTP. Gemini, Claude ou o seu próprio código podem avaliar o que só dá para saber lendo.
- **Testado do jeito que ele pede para testar**: mais de 200 testes e cobertura mínima de 95%. A cada envio, um agente quebrado de propósito também roda, e o teste falha se ele não for bloqueado.
- **Seguro por padrão**: as chaves nunca aparecem em logs ou relatórios, tudo o que a IA escreve é tratado como texto não confiável, e o relatório não tem scripts.

Para usar no seu projeto, siga o [guia](docs/guide.md).

## Licença

[MIT](LICENSE). Feito por [Matheus Ferreira de Souza](https://github.com/matfsouza).
