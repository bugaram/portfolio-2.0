# Ygor / Full Stack

Portfólio em React + TypeScript + Vite. Preto e branco, documentos Markdown UTF-8 e mídia integrada. Layout com margens maiores, perfil proporcional e leitor compacto. Criado em `portifolio 2.0`, reutilizando a API do projeto original.

## Rodar

```sh
npm install
npm run dev
```

Abra `http://127.0.0.1:5173`. Esse comando inicia o Vite e a API juntos. Para configurar as integrações em uma nova instalação, copie `.env.example` para `.env` e preencha as variáveis necessárias. O `.env` está ignorado pelo Git; nunca o publique.

Para produção com Node 22 ou superior:

```sh
npm run build
npm start
```

A API serve o site compilado na porta `PORT` (padrão `8787`), com suporte a Range para avançar vídeos e áudios. O projeto também inclui função em `api/[...path].mjs` e configuração da Vercel. Na Vercel, configure as mesmas variáveis no painel; o arquivo `.env` não é enviado.

## Seu conteúdo

Edite os arquivos reais em `public/content/pt/` e `public/content/en/` usando UTF-8. As abas Sobre, Projetos e Contato são definidas em `src/lib/documents.ts`. Notas e Mídia abrem somente pelos links do README, com botão para voltar e suporte ao histórico do navegador.

```md
# Meu título

Texto, **negrito**, `código`, listas e links.

![Minha imagem](/media/minha-foto.jpg)
![Meu vídeo](/media/meu-video.mp4)
![Minha música](/media/minha-musica.mp3)

[Outro arquivo](notes.md)
```

Coloque os arquivos de mídia em `public/media/` ou use URLs HTTP(S) diretas. Imagens, links Markdown e URLs soltas com extensão de áudio/vídeo viram players. A extensão é reconhecida mesmo com parâmetros na URL. Para arquivos sem extensão, informe o tipo no título: `[Meu áudio](https://exemplo.com/arquivo "audio")` ou `![Meu vídeo](https://exemplo.com/arquivo "video")`. O endereço deve servir o arquivo em um formato que o navegador consiga reproduzir; links para páginas de serviços não são arquivos de mídia.

Mídias consecutivas se organizam em uma grade responsiva, inclusive dentro de listas e citações, mantendo o texto e a ordem do documento. Áudio e vídeo não começam sozinhos. Markdown aceita GFM; HTML bruto não é executado.

O Stack do Sobre usa as mesmas 21 tecnologias de `bugaram/portfolio`, em ícones monocromáticos com tooltip no mouse e no foco do teclado. Os nomes continuam editáveis no Markdown como código inline.

O botão de código permite editar o documento no navegador. `Ctrl+S` salva uma cópia em `localStorage`, separada por idioma e arquivo. Isso não altera os arquivos do site. O menu de três pontos reúne download em UTF-8, importação, salvamento e expansão. Substitua o arquivo em `public/content` para publicar. Também é possível importar arquivos `.md` de até 2 MB e restaurar o original.

O modo Código e as cópias modificadas mostram “Edições locais · não alteram o site” (em inglês: “Local edits · not saved to the site”). A edição não faz upload nem publica conteúdo; o servidor aceita apenas leitura. HTML bruto é ignorado, o React escapa textos e as URLs de links, mídias e APIs passam por uma lista de protocolos permitidos. CSP bloqueia scripts inline, `eval`, objetos, formulários e enquadramento externo. Os cabeçalhos estão no servidor Node e na configuração da Vercel.

## Integrações

Veja `.env.example`. As chaves do Spotify e GitHub são lidas somente pelo backend. Somente variáveis `VITE_` podem entrar no bundle do navegador. Os dados públicos do perfil chegam por `/api/profile`.

- GitHub: perfil, repositórios fixados e fallback para repositórios públicos.
- Discord: presença e atividade via Lanyard. A conta precisa estar disponível na instância Lanyard configurada.
- Música: Spotify OAuth → Spotify pelo Discord, priorizando reprodução ativa.
- Presença unificada: mostra música enquanto há reprodução ativa e volta ao perfil Discord quando não há. A capa e o título abrem diretamente a letra, com link para a faixa no Spotify.
- Letras: consulta separada em `/api/lyrics`, destaque e rolagem do verso atual, pausa do acompanhamento ao rolar manualmente, retomada e tentativa de recarga. Letras sem tempo conhecido aparecem como texto completo, sem simular sincronização.
- `SPOTIFY_PROFILE_URL` e `INSTAGRAM_USER`: links opcionais do perfil.

Os tooltips seguem a composição do shadcn/ui com Radix, usando CSS do projeto. O efeito de estática foi removido. Movimento reduzido é respeitado.

Space Grotesk é a fonte da interface e da leitura; IBM Plex Mono fica no código e nos pequenos indicadores. As fontes são locais, com licenças OFL em `public/fonts/`.

## Verificações

Execute `npm run build` e `npm audit`. Com o servidor de produção ativo (`npm start`), os testes funcionais podem ser executados com Python e Playwright instalados:

```powershell
$env:CHECK_URL='http://127.0.0.1:8787'
python scripts/browser-check.py
python scripts/media-check.py
python scripts/security-check.py
python scripts/server-check.py
node scripts/music-regression.mjs
```

As capturas dos verificadores são salvas no diretório temporário indicado nos scripts. Veja `VERIFICACAO.md` para o escopo e as limitações das verificações realizadas.

## Mídia de demonstração

- Avatar: avatar público atual de `hidecry` no GitHub, com cópia local como fallback.
- Vídeo: demonstração CC0 `flower.mp4` do MDN.
- Fotografia: Unsplash, `photo-1519608487953-e999c86e7455`, uma rua à noite. Exibida em escala de cinza.
- Áudio: ambiente original gerado por `python scripts/generate-ambient.py`, sem dependências.

Troque a mídia e os textos de demonstração pelo seu conteúdo.
