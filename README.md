<h1 align="center">Portfólio de Ygor <sub>v2.0.0</sub></h1>

<p align="center">Projetos, presença e música em tempo real.</p>

## Sobre

O **Início** mostra meu perfil no GitHub e o calendário de contribuições. Em **Discord** ficam a presença, a atividade e a música em reprodução. A aba **Projetos** permite filtrar os repositórios por linguagem; **Contato** reúne os canais para conversar. O site tem versões em português e inglês. No terminal, `help` lista os comandos e `open projects` abre os projetos.

## Previews

O botão de sol ou lua no cabeçalho alterna entre os temas claro e escuro. A preferência fica salva no navegador.

<details>
<summary>Início — desktop</summary>

<a href="./previews/inicio-desktop.png"><img src="./previews/inicio-desktop.png" alt="Página inicial do portfólio no desktop" width="100%" /></a>

</details>

<details>
<summary>Início — mobile</summary>

<a href="./previews/inicio-mobile.png"><img src="./previews/inicio-mobile.png" alt="Página inicial do portfólio no celular" width="100%" /></a>

</details>

<details>
<summary>Discord — desktop e mobile</summary>

[Desktop](./previews/discord-desktop.png) · [Mobile](./previews/discord-mobile.png)

</details>

<details>
<summary>Projetos — desktop</summary>

<a href="./previews/projetos-desktop.png"><img src="./previews/projetos-desktop.png" alt="Página de projetos do portfólio no desktop" width="100%" /></a>

</details>

<details>
<summary>Projetos — mobile</summary>

<a href="./previews/projetos-mobile.png"><img src="./previews/projetos-mobile.png" alt="Página de projetos do portfólio no celular" width="100%" /></a>

</details>

<details>
<summary>Contato — desktop</summary>

<a href="./previews/contato-desktop.png"><img src="./previews/contato-desktop.png" alt="Página de contato do portfólio no desktop" width="100%" /></a>

</details>

<details>
<summary>Contato — mobile</summary>

<a href="./previews/contato-mobile.png"><img src="./previews/contato-mobile.png" alt="Página de contato do portfólio no celular" width="100%" /></a>

</details>

<details>
<summary>Terminal — desktop</summary>

<a href="./previews/terminal-desktop.png"><img src="./previews/terminal-desktop.png" alt="Terminal do portfólio no desktop" width="100%" /></a>

</details>

<details>
<summary>Terminal — mobile</summary>

<a href="./previews/terminal-mobile.png"><img src="./previews/terminal-mobile.png" alt="Terminal do portfólio no celular" width="100%" /></a>

</details>

## Início rápido

Com **Node.js 22.12 ou superior** e npm, execute na raiz do repositório:

```sh
npm ci
npm run dev
```

O comando `npm run dev` inicia o frontend e a API juntos. Abra o endereço exibido no terminal (por padrão, `http://127.0.0.1:5173`). Para configurar as integrações, copie [`.env.example`](.env.example) para `.env` e preencha as variáveis dos serviços que quiser usar.

## Produção

A API e o site rodam no mesmo serviço. O ponto de entrada é `server/index.mjs`: `server/routes/` associa URLs a respostas, `server/services/` consulta GitHub, Discord, Spotify e provedores de letras, e `server/lib/` reúne cache, HTTP e arquivos estáticos. No frontend, `src/lib/api.ts` chama `/api`; os hooks em `src/hooks/` cuidam de estado, atualização e cancelamento. As credenciais ficam no servidor.

A presença do Discord chega por um WebSocket único do Lanyard (`server/services/lanyard.mjs`): a conexão é aberta uma vez por processo, responde ao heartbeat e publica cada atualização no cache. Se cair, o servidor reconecta sozinho e, enquanto isso, a API cai para a leitura REST do mesmo Lanyard.

Com as dependências instaladas, encerre o modo de desenvolvimento e execute:

```sh
npm run build
npm start
```

O servidor entrega o site compilado e a API na mesma porta: `8787` por padrão, configurável por `PORT`. Para verificar se está respondendo, abra `http://localhost:8787/api/health`: a resposta esperada é HTTP 200 com `"ok": true`.

No Railway, conecte o repositório ao serviço e configure em **Variables** apenas as integrações que for usar, seguindo o [`.env.example`](.env.example). Deixe a plataforma fornecer `PORT`. O [`railway.toml`](railway.toml) já define o build, o comando de início e a verificação em `/api/health`.

## Créditos

- **Fontes:** [Space Grotesk](public/fonts/Space-Grotesk-OFL.txt), [DM Sans](public/fonts/DM-Sans-OFL.txt) e [IBM Plex Mono](public/fonts/IBM-Plex-Mono-OFL.txt), distribuídas localmente sob a licença SIL Open Font License.
- **Ícones de tecnologias:** Simple Icons.
- **Ícones de interface:** [Tabler Icons](https://tabler.io/icons).
