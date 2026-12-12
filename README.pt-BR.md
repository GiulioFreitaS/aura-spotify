# AURA

[English](README.md) · **Português** · [Türkçe](README.tr.md)

**Tema e extensão para o Spotify desktop no Windows, Linux e macOS.** AURA coloca a biblioteca, a navegação e a reprodução em painéis flutuantes. O modo imersivo leva a capa para um vinil que gira junto com a música.

[Demonstração](#demonstração) · [Instalação](#instalação) · [Atualizações do Spotify](#atualizações-do-spotify) · [Como usar](#como-usar) · [Desenvolvimento](#desenvolvimento)

**[Atualização de 12 de dezembro · Sua biblioteca no modo imersivo](CHANGELOG.pt-BR.md)** · Abra álbuns, playlists e músicas curtidas sem perder a fila de vista.

## Demonstração

### Modo imersivo com fila

![Modo imersivo do AURA com disco, fila de reprodução e player flutuante](docs/media/aura-imersivo.png)

### Biblioteca e banners

![Playlist aberta na biblioteca imersiva, com a capa atrás do título e a fila à direita](docs/media/aura-banner.jpg)

### Janela do Spotify

![Janela normal do Spotify com navegação em ilha, três painéis e player flutuante](docs/media/aura-paineis.png)

### Letras no modo imersivo

![Letras no painel lateral ao lado do disco de vinil](docs/media/aura-letras.png)

As prévias usam faixas de demonstração e um papel de parede personalizado. As capas usam a imagem dos [Penhascos Cósmicos fotografados pelo Webb](https://science.nasa.gov/asset/webb/cosmic-cliffs-in-the-carina-nebula-nircam-image/), de NASA, ESA, CSA e STScI.

## Recursos

### Janela do Spotify

- **Três painéis em perspectiva** para biblioteca, conteúdo e faixa atual, com uma ilha de navegação e um player flutuante.
- **Iluminação por álbum** nas bordas, na ilha e no player. A cor acompanha a faixa em reprodução, inclusive com um papel de parede personalizado.
- **Animações de navegação** em páginas, menus, cards e controles. Ao iniciar uma faixa, a miniatura viaja até o painel de reprodução. Ao abrir um álbum ou playlist, a capa cresce até o cabeçalho e retorna ao card de origem se ele estiver visível.
- **Papel de parede configurável.** O AURA usa a capa do álbum por padrão. Para usar o papel de parede do sistema, escolha o arquivo da imagem nos ajustes. O mesmo fundo vale para a janela em painéis.

### Modo imersivo

- **Biblioteca com capas** dos álbuns e playlists salvos. Selecione uma capa para abrir as faixas e ver o banner ou vá direto para **Músicas curtidas**.
- **Vinil com a capa inteira**, fundo configurável, relógio opcional e controles de reprodução, volume, posição na faixa, aleatório, repetição e curtidas.
- **Fila interativa** com as faixas adicionadas manualmente acima das próximas do álbum ou da playlist. Selecione uma faixa para pular até ela.
- **Letras no painel lateral ou abaixo do vinil**, com indicação de sincronização por palavra, por linha ou texto simples, conforme a faixa. [LRCLIB](https://lrclib.net/docs)
- **Ajustes persistentes** para transparência dos painéis, cor, fundo, atalho, escurecimento, tamanho do disco e profundidade. **Reduzir movimento** também vale para a janela normal.

## Instalação

### Pelo Marketplace

1. Instale o Spicetify e o Marketplace pelo guia oficial.
2. No Spotify, abra **Marketplace → Temas** e procure **AURA**.
3. Instale o tema e reinicie o Spotify se o Marketplace pedir. O tema carrega o modo imersivo, a fila e as letras.

[Instalação do Spicetify e do Marketplace](https://spicetify.app/docs/getting-started)

### Compatibilidade

| Sistema | Faixas do Spotify suportadas pelo Spicetify 2.46.7 |
| --- | --- |
| Windows | 1.2.14 a 1.3.9 |
| Linux | 1.2.14 a 1.3.8 |
| macOS | 1.2.14 a 1.3.9 |

A referência de teste do AURA no cliente desktop é o Spotify **1.3.9.2055 no Windows**. A matriz do projeto exercita o pacote e a interface em Chromium no Windows, Linux e macOS. [Notas do Spicetify 2.46.7](https://github.com/spicetify/cli/releases/tag/v2.46.7)

### Instalação manual no Windows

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

<details>
<summary>Mostrar os comandos de instalação</summary>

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

## Atualizações do Spotify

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

## Como usar

| Ação | Onde encontrar |
| --- | --- |
| Abrir o modo imersivo | **Ctrl + Alt + A** (Control + Option + A no macOS) ou botão com ícone de disco no player. O menu do perfil também pode oferecer **AURA · Modo imersivo**. |
| Escolher músicas | Abra a **Biblioteca** e filtre por **Álbuns** ou **Playlists**. Clique na capa e depois na faixa para tocar. **Músicas curtidas** abre as faixas salvas. |
| Voltar | **Esc** volta uma etapa por vez. **Reprodução** traz o vinil de volta. **Sair** retorna direto ao Spotify. |
| Alternar o layout em painéis | Ícone de disco na navegação, **AURA · Layout em painéis** no perfil ou **Ajustes → Layout em painéis** no modo imersivo. |
| Mudar o fundo | **Ajustes** no modo imersivo. É possível escolher uma imagem ou voltar a usar a capa do álbum. |
| Deixar o vidro mais transparente | **Ajustes → Cena e cor → Transparência dos painéis**. O controle vale para a janela normal e o modo imersivo. |
| Mostrar letras | **Letras** no menu lateral. Use **−** e **+** no painel da letra para acertar o tempo da faixa atual em passos de 0,1 s. Clique no valor para voltar ao atraso padrão. |
| Reduzir as animações | **Ajustes → Reduzir movimento**. O AURA também respeita a preferência de movimento reduzido do sistema. |

O AURA lê o idioma do Spotify ao abrir. A interface está disponível em português, inglês e turco. Para outros idiomas do Spotify, o AURA usa inglês.

Em janelas estreitas ou baixas, o AURA mantém o papel de parede e o visual dos painéis no layout compacto do Spotify. Maximize a janela para ver os painéis em perspectiva e a navegação flutuante.

O AURA prioriza a letra sincronizada do Spotify para a faixa em reprodução. Se precisar recorrer ao LRCLIB, consulta título, artista, álbum e duração para encontrar a versão certa. A posição da música controla o destaque quando há marcações de tempo. O atraso manual aceita até cinco segundos em cada direção. [API do LRCLIB](https://lrclib.net/docs)

## Atualizar

Pelo Marketplace, abra **Instalados** e aplique a atualização quando estiver disponível.

Para a instalação manual no Windows, guarde uma cópia dos arquivos atuais e atualize `Themes\AURA\user.css`, `Extensions\aura.js` e os módulos `aura-lyrics` e `aura-native` em `Extensions\node_modules` na pasta de dados do Spicetify. Rode `spicetify apply` para carregar a atualização. [Módulos JavaScript do Spicetify](https://spicetify.app/docs/development/js-modules)

## Voltar à configuração anterior

Pelo Marketplace, remova o AURA em **Instalados**.

Para restaurar a instalação manual no Windows, atribua a `$auraBackup` o caminho guardado na instalação.

```powershell
Copy-Item -LiteralPath $auraBackup -Destination (spicetify -c).Trim() -Force -ErrorAction Stop
```

Use `spicetify apply` para reaplicar seus ajustes anteriores. Se o Spotify estava original antes da instalação, use `spicetify restore`. [Restauração do Spicetify](https://spicetify.app/docs/cli/commands#restore)

Para liberar futuras atualizações do Spotify, execute `.\Windows\Atualizacoes-AURA.ps1 unblock`.

## Desenvolvimento

| Pasta | Conteúdo |
| --- | --- |
| [Themes/AURA](Themes/AURA) | Estilos e paleta do tema |
| [Extensions](Extensions) | Extensão, integração com o player, animações e letras |
| [Windows](Windows) | Iniciador e proteção da versão do Spotify para Windows |
| [tests](tests) | Verificações de letras e da interface do Marketplace |

O manifesto aponta para o tema, a paleta, a prévia e o script empacotado que o GitHub Pages serve ao Marketplace.

Rode na raiz do projeto com Node.js 22 ou superior.

```sh
npm ci
npm test
npm run build:marketplace
npx playwright install chromium
npm run test:marketplace
```

Para testar no Spotify, troque de faixa e confira o vinil, a fila e as letras. Escolha um fundo local e volte à capa do álbum. Veja o [histórico de decisões](docs/DECISOES.md).

## Créditos

AURA é uma personalização independente para o Spotify desktop. As letras vêm do Spotify ou do LRCLIB. O módulo de letras inclui js-yaml. [Spicetify](https://spicetify.app/) · [LRCLIB](https://lrclib.net/) · [Licença do js-yaml](Extensions/aura-lyrics/LICENSE-js-yaml.txt)
