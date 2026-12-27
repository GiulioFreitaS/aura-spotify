<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="../media/after-hours/rooftop-cover.png">
  <img src="../media/after-hours/rooftop.webp" alt="AURA After Hours" width="100%">
</picture>

[English](../../README.md) · **Português** · [Türkçe](../tr/README.md)

<p align="center">
  <a href="https://discord.gg/XuTTMnUaJ3"><img src="../media/after-hours/discord.svg" width="248" alt="Entre no nosso Discord"></a>
</p>

**Um toca-discos pro Spotify no computador. Escolha um álbum, acompanhe a letra e veja o clipe sem sair do player.**

[Instalar](#instalação) · [Modo cinema](#modo-cinema) · [Controles](#como-usar) · [Galeria](#demonstração) · [Atualizar](#atualizar) · [Novidades](CHANGELOG.md)

![AURA com VOGUE com o vinil, a fila e os controles de reprodução](../media/after-hours/screens/vinyl.png)

## Instalação

Windows · macOS · Linux

1. Configure o [Spicetify e o Marketplace](https://spicetify.app/docs/getting-started/) no Spotify para computador.
2. Abra **Marketplace → Themes** e procure **AURA After Hours** de **GiulioFreitaS**. Instale o tema e permita o carregamento do JavaScript que inclui o player e os ajustes.
3. Toque uma música e clique no **vinil flutuante no canto inferior direito** ou aperte **Ctrl + Alt + A** (**Control + Option + A** no Mac).

A **engrenagem no topo** abre os ajustes do AURA. O **disco ao lado dela** ativa ou desativa os painéis flutuantes.

Em **Ajustes → AURA Scenes**, dê um nome ao visual atual e salve até seis cenas locais. Aplicar uma cena preserva os atalhos, os ajustes de tempo das letras e a preferência de movimento reduzido.

Em **Ajustes → Efeitos**, ative ou desative **Ambient Sync**, **Vinyl Exchange**, **Lyrics Spotlight** e **Album Experience** separadamente.

No topo do imersivo, o **Modo Foco** esconde as laterais até você apertar **Esc**. O **Mini Player** fica sobre o Spotify. Arraste pelo título e clique na capa para voltar ao imersivo. O botão para destacar em outra janela aparece nos clientes compatíveis.

Clique na lua de **Sessão** para ver o **Music Journey**. Ele soma o tempo ouvido, conta faixas e artistas principais distintos e mostra as três músicas com mais tempo de reprodução. Você pode interromper a contagem ou limpar o histórico. Os dados da sessão ficam na memória até fechar ou recarregar o Spotify.

Em **Sleep Mode**, escolha de 1 a 180 minutos. O temporizador continua ao sair do imersivo. Nos últimos 30 segundos, o volume do Spotify diminui gradualmente. Ao fim do tempo, o AURA espera a confirmação da pausa antes de restaurar o volume. Se a pausa não for confirmada, o volume permanece baixo. Cancelar durante o fade restaura o nível anterior. Ajustes manuais durante o fade têm prioridade. O temporizador é local e termina ao fechar ou recarregar o Spotify.

O Sleep Mode só inicia quando o Spotify confirma a reprodução neste computador. Mudar de dispositivo encerra o temporizador. Ao trocar de janela, o imersivo suspende as atualizações visuais e volta ao ponto atual quando você retorna. No modo Cinema, o vídeo continua sincronizado enquanto estiver visível.

Em **Ajustes → Letras**, ative ou desative a **Bolinha de karaokê**. Os saltos acompanham os tempos das palavras quando disponíveis. Se houver apenas tempos por linha, o AURA estima os saltos. A bolinha fica oculta durante a rolagem manual e com movimento reduzido.

<details>
<summary><strong>O Marketplace está pedindo para mudar current_theme para marketplace</strong></summary>

Se quiser que o Marketplace gerencie o tema, rode os comandos no terminal e abra a aba Themes de novo. Isso substitui a seleção do tema manual atual.

```sh
spicetify config current_theme marketplace
spicetify apply
```

[Spicetify CLI](https://spicetify.app/docs/cli/commands)

</details>

## Modo cinema

Toque uma música **neste computador**. Quando o Spotify oferecer o videoclipe, clique em **Modo cinema** abaixo do título. O clipe ocupa o lugar do vinil e o papel de parede escurece.

| No player | O que acontece |
| --- | --- |
| **Letras** | Recolhe a letra pra ampliar o vídeo ou traz os versos de volta ao lado do clipe. |
| **1º verso agora** | Se a introdução do clipe adiantar a letra, clique ao ouvir o primeiro verso. O AURA salva o ajuste só para esse vídeo. |
| **Mover o mouse** | Mostra os controles de reprodução depois que eles somem. |
| **Voltar ao vinil** ou **Esc** | Recupera o disco e a posição anterior das letras. |

**O botão não apareceu?** Confira se o Spotify oferece **Mudar para vídeo** nessa faixa e nesse computador. Canvas em loop, podcasts em vídeo e músicas tocando no celular pelo Spotify Connect não ativam o modo cinema. A sincronia da letra depende da faixa.

## Como usar

| Quero… | Onde encontrar |
| --- | --- |
| Trocar o papel de parede | **Ajustes → Cena e cor → Escolher imagem**. Para desfazer, clique em **Usar capa do álbum**. |
| Ver mais do fundo | Aumente a **Transparência dos painéis**. O controle vale pros dois modos. |
| Mudar a fonte do título no vinil | Em [**Ajustes → Tipografia**](../media/after-hours/screens/typography.png), escolha a fonte e ajuste o tamanho de 70% a 130%. Títulos longos encolhem para caber. Georgia é a fonte original. |
| Tocar um álbum ou playlist | **Biblioteca → Álbuns / Playlists**. Clique na capa e depois na faixa. |
| Começar por uma curtida | **Músicas curtidas → faixa**. O Spotify continua pela coleção na ordem de reprodução atual. |
| Pular para outra música | Selecione uma faixa em **A seguir**. As músicas adicionadas manualmente aparecem primeiro. |
| Ajustar a letra | Em **Letras**, use **− / +** em passos de 0,1 s. Clique no valor para zerar o ajuste da faixa. |
| Reduzir animações | Ative **Reduzir movimento** nos ajustes. O AURA também respeita a preferência do sistema. |
| Voltar | **Esc** volta uma etapa. **Reprodução** traz o vinil de volta. **Sair** fecha o imersivo. |

<details>
<summary><strong>Tamanho da janela, idiomas e fontes das letras</strong></summary>

Em janelas pequenas, o AURA mantém o vidro e o papel de parede no layout compacto do Spotify. Maximize para ver a navegação flutuante e os painéis inclinados. O AURA acompanha o idioma do Spotify em português, inglês e turco. Nos demais idiomas, usa inglês.

O AURA busca primeiro a letra sincronizada do Spotify. Quando consulta o [LRCLIB](https://lrclib.net/docs), envia o título, artista, álbum e duração. Dependendo da faixa, pode haver sincronia por palavra, por linha, texto simples ou nenhuma letra. Você pode ajustar o tempo em até cinco segundos para cada lado por música.

</details>

## Demonstração

Clique em uma captura para ver em tamanho original.

| Painéis flutuantes | Músicas curtidas no desktop |
| :---: | :---: |
| [![Painéis flutuantes](../media/after-hours/screens/desktop.png)](../media/after-hours/screens/desktop.png) | [![Músicas curtidas no desktop](../media/2026-12-13/liked-songs.png)](../media/2026-12-13/liked-songs.png) |
| **Biblioteca no imersivo** | **Capa e faixas do álbum** |
| [![Biblioteca no imersivo](../media/after-hours/screens/library.png)](../media/after-hours/screens/library.png) | [![Capa e faixas do álbum](../media/after-hours/screens/album.png)](../media/after-hours/screens/album.png) |

[![Letras sincronizadas](../media/after-hours/screens/lyrics.png)](../media/after-hours/screens/lyrics.png)

## Atualizar

Se instalou pelo Marketplace, abra **Marketplace → Installed**, aplique a atualização do AURA quando aparecer e recarregue o Spotify. Se o próprio Spotify atualizou, confira a [compatibilidade do Spicetify](https://github.com/spicetify/cli/releases).

Para a instalação manual no Windows, guarde uma cópia dos arquivos atuais e atualize `Themes\AURA\user.css`, `Extensions\aura.js` e os módulos `aura-lyrics` e `aura-native` em `Extensions\node_modules` na pasta de dados do Spicetify. Rode `spicetify apply` para carregar a atualização. [Módulos JavaScript do Spicetify](https://spicetify.app/docs/development/js-modules)

<details>
<summary><strong>Voltar à configuração anterior</strong></summary>

Pelo Marketplace, remova o AURA em **Instalados**.

Para restaurar a instalação manual no Windows, atribua a `$auraBackup` o caminho guardado na instalação.

```powershell
Copy-Item -LiteralPath $auraBackup -Destination (spicetify -c).Trim() -Force -ErrorAction Stop
```

Use `spicetify apply` para reaplicar seus ajustes anteriores. Se o Spotify estava original antes da instalação, use `spicetify restore`. [Restauração do Spicetify](https://spicetify.app/docs/cli/commands#restore)

Para liberar futuras atualizações do Spotify, execute `.\Windows\Atualizacoes-AURA.ps1 unblock`.

</details>

## Configuração avançada

<details>
<summary><strong>Versão de referência, compatibilidade e cobertura de testes</strong></summary>

| Sistema | Faixas do Spotify suportadas pelo Spicetify 2.46.7 |
| --- | --- |
| Windows | 1.2.14 a 1.3.9 |
| Linux | 1.2.14 a 1.3.8 |
| macOS | 1.2.14 a 1.3.9 |

A referência de teste do AURA no cliente desktop é o Spotify **1.3.9.2055 no Windows**. A matriz do projeto exercita o pacote e a interface em Chromium no Windows, Linux e macOS. [Notas do Spicetify 2.46.7](https://github.com/spicetify/cli/releases/tag/v2.46.7)

</details>

<details>
<summary><strong>Instalação manual no Windows</strong></summary>

#### 1. Preparar o Spotify e baixar o AURA

Abra o Spotify e entre com sua conta. Instale o Spicetify pelo guia oficial e reabra o PowerShell para reconhecer o comando. [Instalação do Spicetify no Windows](https://spicetify.app/docs/getting-started#windows)

[Baixe o ZIP do AURA](https://github.com/GiulioFreitaS/aura-spotify/archive/refs/heads/main.zip) e extraia a pasta, ou clone o repositório.

```powershell
git clone https://github.com/GiulioFreitaS/aura-spotify.git
Set-Location .\aura-spotify
```

Se quiser manter a versão compatível, [bloqueie as atualizações automáticas](#atualizações-do-spotify) antes de sair do Spotify. Aplique a proteção assim que a versão testada estiver instalada.

Abra o PowerShell na pasta que contém `README.md`, `Themes` e `Extensions`. Gere a configuração com `spicetify`. Em uma instalação nova, faça o backup inicial do Spotify original. Se já usa Spicetify, use o backup existente. [Comandos do Spicetify](https://spicetify.app/docs/cli/commands)

```powershell
spicetify --version
spicetify
spicetify backup
```

#### 2. Ativar o AURA

Execute o bloco na pasta do projeto. Ele guarda a configuração anterior em um arquivo datado. Anote o caminho exibido para poder restaurá-la.

```powershell
$auraData = (spicetify path userdata).Trim()
$auraConfig = (spicetify -c).Trim()

if (!(Test-Path -LiteralPath $auraConfig -PathType Leaf)) {
    throw 'Execute spicetify para gerar config-xpui.ini antes de continuar.'
}

$auraFiles = [ordered]@{
    '.\Themes\AURA'            = 'Themes\AURA'
    '.\Extensions\aura.js'     = 'Extensions\aura.js'
    '.\Extensions\aura-lyrics' = 'Extensions\node_modules\aura-lyrics'
    '.\Extensions\aura-native' = 'Extensions\node_modules\aura-native'
}

foreach ($auraRelativePath in $auraFiles.Values) {
    $auraTarget = Join-Path $auraData $auraRelativePath
    if (Test-Path -LiteralPath $auraTarget) {
        throw 'Já existe uma instalação do AURA. Consulte a seção Atualizar.'
    }
}

$auraBackupName = 'AURA-config-' + (Get-Date -Format 'yyyyMMdd-HHmmssfff') + '.ini'
$auraBackup = Join-Path ([IO.Path]::GetTempPath()) $auraBackupName
Copy-Item -LiteralPath $auraConfig -Destination $auraBackup -ErrorAction Stop
Write-Output "Backup da configuração em $auraBackup"

foreach ($auraFile in $auraFiles.GetEnumerator()) {
    $auraTarget = Join-Path $auraData $auraFile.Value
    $auraParent = Split-Path -Parent $auraTarget
    New-Item -ItemType Directory -Path $auraParent -Force -ErrorAction Stop | Out-Null
    Copy-Item -LiteralPath $auraFile.Key -Destination $auraTarget -Recurse -ErrorAction Stop
}

spicetify config extensions aura.js
if ($LASTEXITCODE -ne 0) { throw 'Falha ao ativar a extensão AURA.' }

spicetify config current_theme AURA color_scheme Vinil inject_css 1 replace_colors 1 expose_apis 1
if ($LASTEXITCODE -ne 0) { throw 'Falha ao selecionar o tema AURA.' }

spicetify apply
if ($LASTEXITCODE -ne 0) { throw 'Falha ao aplicar o AURA ao Spotify.' }
```

</details>

<details>
<summary><strong>Reaplicar o Spicetify ou gerenciar atualizações do Spotify no Windows</strong></summary>

### Atualizações do Spotify

Ao atualizar o Spotify, confira a compatibilidade e reaplique o Spicetify. [Atualizações do Spicetify](https://spicetify.app/docs/getting-started#updating)

No Windows, o cliente pode atualizar na próxima abertura e substituir os arquivos que carregam o Spicetify. Para manter o Spotify na **1.3.9.2055**, use o comando abaixo no PowerShell, na pasta do AURA.

```powershell
.\Windows\Atualizacoes-AURA.ps1 block
```

O bloqueio usa permissões locais na pasta `%LOCALAPPDATA%\Spotify\Update`. Ele vale ao abrir pelo atalho normal e após reiniciar o Windows. Se já existir uma atualização pendente, o script guarda os arquivos em uma pasta `Update-AURA-*` ao lado. [Proteção do atualizador no Spicetify](https://github.com/spicetify/cli/releases/tag/v3.0.0-beta.14)

| Quando usar | Comando |
| --- | --- |
| Conferir o bloqueio | `.\Windows\Atualizacoes-AURA.ps1 status` |
| Liberar as atualizações | `.\Windows\Atualizacoes-AURA.ps1 unblock` |
| Bloquear e abrir o Spotify | `.\Windows\Iniciar-AURA.ps1 -BloquearAtualizacoes` |

### Quando o layout volta ao padrão

Se o Spotify já atualizou, volte à **1.3.9.2055** do instalador desktop e aplique o bloqueio antes de reiniciar o cliente. Se já tiver ativado o AURA, o iniciador pode reaplicar a personalização e abrir o Spotify em seguida.

```powershell
.\Windows\Iniciar-AURA.ps1 -BloquearAtualizacoes -Reaplicar
```

Para reaplicar o AURA instalado manualmente, execute `spicetify apply` depois de bloquear as atualizações e fechar o Spotify.

</details>

<details>
<summary><strong>Desenvolvimento · Estrutura do projeto e testes locais</strong></summary>

| Pasta | Conteúdo |
| --- | --- |
| [Themes/AURA](../../Themes/AURA) | Estilos e paleta do tema |
| [Extensions](../../Extensions) | Extensão, integração com o player, animações e letras |
| [Windows](../../Windows) | Iniciador e proteção da versão do Spotify para Windows |
| [tests](../../tests) | Verificações de letras e da interface do Marketplace |

O manifesto aponta para o tema, a paleta, a prévia e o script empacotado que o GitHub Pages serve ao Marketplace.

Rode na raiz do projeto com Node.js 22 ou superior.

```sh
npm ci
npm test
npm run build:marketplace
npx playwright install chromium
npm run test:marketplace
```

Para testar no Spotify, troque de faixa e confira o vinil, a fila e as letras. Escolha um fundo local e volte à capa do álbum. Veja o [histórico de decisões](DECISOES.md).

</details>

## Créditos

AURA é uma personalização independente para o Spotify desktop. As letras vêm do Spotify ou do LRCLIB. O módulo de letras inclui js-yaml. [Spicetify](https://spicetify.app/) · [LRCLIB](https://lrclib.net/) · [Licença do js-yaml](../../Extensions/aura-lyrics/LICENSE-js-yaml.txt)
