# AURA · Novidades

[English](../CHANGELOG.md) · **Português** · [Instalação](README.md#instalação)

## 27 de dezembro de 2026 · AURA 2.0 — After Hours

**🇧🇷 Português · AURA 2.0 · v2026.12.27**
**12 novidades e melhorias de desempenho**

1. **AURA Startup** — A marca vira cinco painéis enquanto o Spotify carrega. Clique pra pular.
2. **Ambient Sync** — As cores da capa iluminam o fundo e a borda do vinil.
3. **Vinyl Exchange** — Na troca de faixa, um disco sai e o próximo entra.
4. **Album Experience** — O disco sai da capa ao lado das faixas, com a arte ao fundo. Ao voltar, a animação se inverte.
5. **Vinil flutuante** — Clique no disco no canto inferior direito pra entrar no imersivo.
6. **Lyrics Spotlight** — Os versos deslizam pelo painel central e a música fica à direita.
7. **Bolinha de karaokê** — Pula de palavra em palavra. Se a letra só tiver tempos por linha, os saltos são estimados.
8. **AURA Scenes** — Salve até seis visuais com fundo, cores, fontes e efeitos.
9. **Modo Foco** — Esconda as laterais e aperte Esc pra voltar.
10. **Mini Player** — Arraste pelo título ou abra em outra janela nos clientes compatíveis.
11. **Music Journey** — Veja tempo ouvido, total de faixas e artistas e seu top 3 da sessão.
12. **Sleep Mode** — Escolha de 1 a 180 min. O volume diminui nos últimos 30 s e volta após a pausa confirmada.

**Ajustes** — Menos trabalho em segundo plano, transparência de volta ao usar Alt+Tab, abertura mais fluida, efeitos configuráveis, fila responsiva e foco por teclado. Clicar na letra mantém a bolinha e a animação dos versos.

## 17 de dezembro de 2026 · AURA — In Motion · Hotfix

**v2026.12.17.1** · Correções de bugs e estabilidade.

- **Vinil** — Corrigida a rotação durante falhas de leitura do player ou do dispositivo no Cinema.
- **Biblioteca** — Corrigidas as animações de abertura e retorno de álbuns e playlists.
- **Capas** — Imagens indisponíveis e informações incompletas não bloqueiam mais as transições.
- **Fila** — Corrigidas interrupções nas animações durante atualizações da reprodução.
- **Letras** — Preservada a última posição válida em falhas temporárias de sincronização.
- **Navegação** — Recuperação automática das animações após falhas no histórico do Spotify.
- **Efeitos visuais** — Elementos temporários são removidos em caso de falha nas animações.
- **Player** — Falhas individuais nos controles não interrompem mais as demais animações.

## 17 de dezembro de 2026 · AURA — In Motion

**v2026.12.17** · Ao abrir um álbum, o vinil ganha as cores da capa, desliza para fora dela e gira até ficar ao lado das faixas. Nas playlists, as capas se abrem em leque. Ao voltar à Biblioteca, a animação faz o caminho inverso.

- A Biblioteca e as Músicas Curtidas ganharam um novo visual e paginação mais simples. Álbuns e playlists agora exibem um disco giratório e capas em alta resolução.
- Um indicador desliza entre as opções do menu imersivo. As transições entre páginas e abas ficaram mais suaves, e os botões respondem ao cursor e ao clique com luz e sombra.
- A fila de reprodução ganhou um novo layout. O AURA também agrupa atualizações do cursor e respeita a preferência por movimento reduzido.

## 16 de dezembro de 2026 · Desempenho

**v2026.12.16** · O script do AURA no Marketplace ficou 38% menor, de 338 KB para 210 KB antes da compressão.

- Durante a reprodução, o AURA agrupa avisos de progresso que chegam em sequência e usa a posição mais recente para atualizar o player. Pausar, trocar de faixa e avançar ou voltar com a música pausada continuam com resposta imediata.
- Em uma simulação com 1.200 eventos de progresso, as consultas à duração da faixa caíram de 2.400 para 15. A barra chegou à mesma posição final.

## 14 de dezembro de 2026 · Tipografia

**v2026.12.14** · Abra **Ajustes → Tipografia** e experimente 12 fontes com a música que está tocando. Shrikhand é a nova fonte padrão. Se preferir o visual original, escolha Georgia.

- Ajuste o tamanho do título de 70% a 130%. O AURA salva a escolha e reduz títulos longos para caber ao lado do disco.
- Só a fonte escolhida é carregada. Se o download falhar, o player usa Georgia.
- Corrigimos um travamento que acontecia quando o título ficava entre dois tamanhos de fonte.

[Ver os ajustes de tipografia](../media/after-hours/screens/typography.png)

## 13 de dezembro de 2026 · Modo cinema

**v2026.12.13** · Toque uma música neste computador e abra o imersivo. Se o Spotify oferecer o videoclipe, **Modo cinema** aparece abaixo do título. Nas faixas sem clipe, o vinil continua como antes.

- **Assista com a letra ao lado.** O AURA usa o vídeo e o tempo de reprodução do Spotify. Recolha a letra para ampliar a imagem ou traga os versos de volta com um clique. **Esc** restaura o disco e a posição anterior da letra.
- **Acerte a entrada da letra.** O AURA busca primeiro a letra sincronizada do próprio vídeo. Se a letra adiantar durante a introdução, clique em **1º verso agora** quando ouvir o primeiro verso. O ajuste fica salvo só naquele clipe, sem alterar a versão em áudio.
- **Leia os títulos longos.** O tamanho do título se adapta ao espaço ao lado do vinil. Na tela normal, a busca abre de forma mais suave e o relógio aparece ao lado do perfil quando há espaço.
- **Revele os controles da janela no Windows.** Mova o mouse até o topo do Spotify ou pressione **Tab** para ver os botões de minimizar, maximizar e fechar.
- **Correção no Spotify Connect.** O modo cinema agora verifica qual aparelho está tocando. Se for o celular, selecione este computador na lista de dispositivos do Spotify. O tempo de espera pelo clipe fica pausado enquanto a janela está oculta.
- **Abra os ajustes direto no desktop.** Use a engrenagem no topo ou **AURA · Ajustes** no menu do perfil. O papel de parede e a transparência valem para os dois modos.
- **Continue pelas músicas curtidas.** Ao tocar uma faixa pelo catálogo imersivo, o Spotify segue pela coleção, mesmo entre páginas. O aleatório e as faixas adicionadas à fila continuam valendo.
- **Abra o Spotify sem precisar apertar Esc.** O AURA mantém a biblioteca como você deixou. A animação da barra de progresso agora roda separada do vidro para reduzir as piscadas no painel.

[Instalação e controles](README.md#instalação) · [Capturas](README.md#demonstração)

## 12 de dezembro de 2026 · Sua biblioteca no modo imersivo

**v2026.12.12** · Abra uma playlist, escolha uma música e volte pro vinil. A fila e os controles continuam à mão o tempo todo.

![Playlist no AURA com a capa atrás do título e a faixa atual em destaque](../media/archive/aura-banner.jpg)

### Escolha pela capa

Abra a **Biblioteca** para ver seus álbuns e playlists. Use os filtros e clique em uma capa para ver as faixas. A própria arte vira um banner atrás do título. Se a imagem falhar, o nome e os controles continuam disponíveis.

![Biblioteca do AURA com os filtros Tudo, Álbuns e Playlists](../media/archive/aura-library.jpg)

### Vá direto às favoritas

**Músicas curtidas** agora abre no painel central. Clique em uma faixa para tocar. O destaque na lista acompanha a música que está tocando.

![Músicas curtidas no painel central e fila à direita](../media/archive/aura-liked-songs.jpg)

| Para fazer isso | Use |
| --- | --- |
| Voltar ao mesmo ponto do catálogo | **Voltar** ou **Esc** na lista de faixas |
| Ir direto pro vinil | **Reprodução** |
| Fechar o modo imersivo de uma vez | **Sair** |

### Movimento e letras

- O vinil, o título, o menu e a fila aparecem em sequência ao longo de quase um segundo. **Reduzir movimento** pula essa animação.
- Na janela normal, as capas das playlists agora se expandem até o cabeçalho, como as dos álbuns. Ao voltar, a capa retorna ao card de origem se ele estiver visível.
- Nas letras sincronizadas, o destaque acompanha a próxima palavra ou linha e se reajusta quando você pausa ou pula para outro trecho.

### Otimizações e correções

- A biblioteca carrega **32 itens por página** e busca as miniaturas conforme elas se aproximam da área visível.
- A fila reaproveita as linhas que continuam iguais. Uma música nova pode entrar sem reconstruir a lista inteira.
- O AURA evita verificar o layout quando a janela está oculta e para de agendar destaques ao fechar as letras.
- Usar o teclado deixou de desenhar aquele retângulo em volta do título da música. Os controles continuam mostrando o foco.
- Ao trocar de tela, o AURA descarta respostas atrasadas da lista anterior. Se algo falhar, **Tentar novamente** recarrega a página.

**Como atualizar** · Confira **Marketplace → Installed** ou siga o [guia de atualização manual](README.md#atualizar).

*As capturas usam faixas de demonstração e um papel de parede personalizado. As capas usam a imagem dos [Penhascos Cósmicos fotografados pelo Webb](https://science.nasa.gov/asset/webb/cosmic-cliffs-in-the-carina-nebula-nircam-image/), de NASA, ESA, CSA e STScI.*
