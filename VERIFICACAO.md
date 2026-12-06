# Verificação da entrega

Build TypeScript/Vite aprovado, sem avisos de tamanho de chunk. Aplicação compilada servida em `http://127.0.0.1:8787` e aberta no painel do navegador.

Revisão de 06/12/2026: posições e proporções adaptadas do modo Cyber de `https://brunno.rest/`, medido no Chromium. Em 1440 × 900: margem lateral de 140,8 px, avatar de 335,7 px, intervalo de 43,9 px e documento de 778,7 × 719,8 px, ambos começando em y = 73,8 px. Em 1024 × 900: avatar de 271,6 px e documento de 630 × 582,4 px. Dimensões calculadas em CSS a partir do quadro de referência de 1440 × 1024, sem transformar a árvore do DOM. Abaixo de 1024 px o perfil fica centralizado acima do documento; em 390 px o avatar mede 350 px, com margens de 20 px. Capturas `cyber-layout-1440.png`, `cyber-layout-1024.png` e `cyber-layout-390.png` registradas; desktop e celular inspecionados.

Markdown com navegação compacta, fonte local Space Grotesk e leitura sem ASCII, sintaxe decorativa ou números de linha. Estática removida do código, estilos e controles. Discord e música continuam no componente unificado. Atualização de presença preserva os mesmos elementos de áudio e Stack: callbacks e componentes de renderização do Markdown estabilizados. Regressão reproduzida antes da correção e verificada na suíte geral após a correção.

Revisão atual de cores: fundo `#090909`, documento `#111`, cards e players `#1b1b1b`, menus e tooltips `#242424`, hover `#2c2c2c` e seleção `#333`. Papéis centralizados em variáveis CSS; títulos e destaques permanecem claros. Abas ativas têm preenchimento cinza e indicador inferior, com contorno de teclado reservado ao foco. Aviso de edição local aparece no modo Código e nas cópias modificadas, em PT/EN. Capturas `colors-about-1440.png`, `colors-about-390.png`, `colors-projects-1440.png` e `colors-source-menu.png` inspecionadas.

Contraste medido no Chromium na revisão de cores em 14 pares renderizados de texto/fundo, incluindo documento, abas, áudio, tooltip, cards normal/hover, código, status e menu: mínimo de 5,84:1 (aba inativa), acima de 4,5:1 nos pares avaliados. A medição usa os fundos efetivos dos ancestrais. Não representa auditoria de todo estado possível. A revisão de proporções conserva os mesmos tokens de cor. Build, suíte geral, suíte de mídia e segurança aprovados após a adaptação do layout.

## Navegador real

Executado `scripts/browser-check.py` contra a versão compilada com Chromium headless:

- Telas 1920, 1440, 1024, 820, 768, 390 e 320 px: sem overflow horizontal da página, avatar carregado. No desktop, alinhamento superior, margens mínimas e documento usando mais de 60% da largura disponível verificados.
- UTF-8: renderização, edição, `Ctrl+S`, persistência após recarregar, download, importação e restauração do original.
- Segurança do Markdown: scripts HTML e URLs `javascript:` não executam.
- Áudio: metadados, reprodução, pausa, avanço e silêncio. Vídeo: reprodução real. Imagens: ampliação e fechamento por Escape.
- Abas, PT/EN, menu de ações do arquivo, expansão, Escape e tooltip Radix. Ausência da estática e dos números de linha na leitura verificada.
- Navegação com três abas: Sobre, Projetos e Contato. Notas e Mídia acessíveis pelo README, com botão de retorno e histórico do navegador. Os 21 ícones de Stack correspondem ao componente `LanguageCinema` de `bugaram/portfolio`; tooltips testados com mouse e foco do teclado. Espaçamento mínimo de 19 px entre linguagem e estrelas dos repositórios verificado no navegador.
- Estados controlados: Spotify substitui Discord; pausa retorna ao Discord. Letra longa no verso 36 automaticamente visível em desktop e celular; rolagem manual pausa o acompanhamento e botão permite retomá-lo. Capa e título abrem a letra diretamente, com link para o Spotify. Capturas `lyrics-desktop.png` e `lyrics-mobile.png` usam dados fictícios apenas no teste.
- Letra da faixa real em reprodução também validada no Chromium: verso atual dentro da área visível (`lyrics-real.png`).
- Movimento reduzido respeitado e nenhum erro JavaScript não tratado.
- APIs reais: perfil e estado retornaram 200; seis repositórios renderizados. GitHub e Discord funcionando. Spotify OAuth não configurado; reprodução chega pelo Discord.

Last.fm removido a pedido: sem links, perfil musical, rankings, consultas automáticas ou rota ativa. As letras continuam pelo LRCLib/Musixmatch.

`node scripts/music-regression.mjs`: busca de letra vazia sem cache de 24 horas, recarga imediata, tempos em milissegundos e rota da integração removida retornando 404. A consulta de presença não aguarda letras.

`python scripts/media-check.py`: documento com cinco imagens, quatro áudios e três vídeos, incluindo mídia entre trechos de texto, listas e citações. Agrupamento por tipo conserva a ordem; reprodução de URLs de outro domínio, parâmetros e arquivos sem extensão com título `audio`/`video` validada usando respostas controladas com arquivos reais. Nenhuma reprodução automática, sobreposição ou overflow em 320, 390, 768, 1024 e 1440 px. Capturas `mixed-media-*.png` e `gallery-*.png` inspecionadas em desktop e celular.

Verificação adicional com URLs HTTPS reais do MDN, sem interceptação de rede: áudio MP3 e vídeo MP4 carregaram e reproduziram no documento. Links precisam apontar para arquivos compatíveis com o navegador; páginas de serviços permanecem links comuns.

## Servidor

Executado `python scripts/server-check.py`: Range parcial e sufixo, Range inválido (416), MIME de áudio/vídeo/fontes, Markdown UTF-8, arquivos inexistentes (404), proteção de arquivos ocultos, métodos de API, ETag/304 e ausência dos valores privados do `.env` nos arquivos do bundle.

## Edição local e conteúdo executável

`python scripts/security-check.py` aprovado contra o servidor compilado: scripts, atributos de evento, iframe, SVG e formulário em HTML bruto não entram no DOM do Markdown. Links `javascript:` (incluindo entidades, tabulações e variação de caixa), `data:` e `file:` rejeitados. Links HTTP(S), e-mail, documentos internos e código como texto continuam funcionando. URLs vindas das APIs de perfil, repositórios e música também são validadas antes de virarem links ou fontes de mídia.

CSP efetiva rejeita script inline inserido diretamente no DOM e não permite `eval`; configuração aplicada no Node e preparada na Vercel. Consultas da interface usam `/api` na mesma origem, com proxy do Vite em desenvolvimento. O verificador do navegador passou sem liberar CSP; esperas dos testes usam funções em vez de avaliar expressões como strings.

Salvar e recarregar preserva a edição apenas no contexto local; outro navegador independente continua recebendo o README original. Nenhuma requisição de escrita é disparada ao editar/salvar. POST, PUT, PATCH e DELETE ao documento retornam 405, e os bytes do conteúdo publicado permanecem iguais. Build, suíte geral, suíte de mídias, servidor e regressão musical aprovados. Isso cobre os caminhos testados; não constitui garantia de ausência de toda vulnerabilidade.

## Limites

`GATE: ERROR` — os arquivos `references/` e `scripts/` da instalação local de `design-taste-frontend` não existem; o checker específico da skill não pôde ser executado. A verificação visual e funcional foi feita pelo navegador e pelos testes descritos acima.

Deploy público na Vercel não foi executado; a configuração e a função da API foram preparadas. Ainda cabe validar as integrações no ambiente de hospedagem depois de configurar as variáveis.

O vídeo CC0 do MDN, a foto noturna do Unsplash e o áudio ambiente gerado são mídias de demonstração para substituir. As fontes possuem licenças locais em `public/fonts/`; os demais créditos e instruções estão no README.

Capturas atualizadas do redesign, inspecionadas em desktop e celular: `C:\Users\ygor\AppData\Local\Temp\opencode\portfolio-2\layout-*.png`, `projects.png` e `music-390.png`.
