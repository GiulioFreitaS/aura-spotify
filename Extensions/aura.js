(function startAura() {
  "use strict";

  const PREFERENCES_KEY = "aura:preferences";
  // Fontsource files are static cuts. Only the selected face is registered.
  const TITLE_FONTS = [
    { name: "Space Grotesk", group: "modern", weight: 600, spacing: -.042 },
    { name: "Outfit", group: "modern", weight: 600, spacing: -.035 },
    { name: "Manrope", group: "modern", weight: 700, spacing: -.045, version: "5.3.2" },
    { name: "Shrikhand", group: "retro", scale: .8, spacing: -.025 },
    { name: "Righteous", group: "retro", scale: .9, spacing: -.025 },
    { name: "Fredoka", group: "retro", weight: 600, spacing: -.025 },
    { name: "Barlow Condensed", group: "urban", weight: 700, scale: 1.06, spacing: -.014 },
    { name: "Anton", group: "urban", scale: .93 },
    { name: "Yellowtail", group: "signature", scale: 1.08 },
    { name: "Caveat", group: "signature", weight: 700, scale: 1.08 },
    { name: "Bodoni Moda", group: "classic", weight: 600, style: "italic", scale: .88, spacing: -.047 },
    { name: "Georgia", group: "classic", system: true, spacing: -.055 },
  ];
  const EFFECTS = {
    ambientSync: "Ambient Sync", vinylExchange: "Vinyl Exchange",
    lyricsSpotlight: "Lyrics Spotlight", albumExperience: "Album Experience",
  };
  const VISUAL_DEFAULTS = {
    ...Object.fromEntries(Object.keys(EFFECTS).map(key => [key, true])),
    dim: 32, colorMode: "album", accent: "#dba581", discSize: 100, depth: 72, panelTransparency: 0,
    lyricsSize: 100, lyricsPosition: "side", lyricsBall: true, showClock: true, showQueue: true,
    reduceMotion: false, autoHide: false, titleFont: "Shrikhand", titleScale: 100,
  };
  const NATIVE_DEFAULTS = { nativeLayout: true };
  const DEFAULTS = {
    version: 4, modifiers: "ctrl-alt", key: "A", background: null, lyricsOffsetMs: 0, lyricsTrackOffsets: {},
    ...VISUAL_DEFAULTS, ...NATIVE_DEFAULTS,
  };
  const VISUAL_RANGES = { dim: [0, 80], discSize: [70, 116], depth: [0, 100], lyricsSize: [80, 135], panelTransparency: [0, 100], titleScale: [70, 130] };
  const VISUAL_TOGGLES = [...Object.keys(EFFECTS), "lyricsBall", "showClock", "showQueue", "reduceMotion", "autoHide"];
  const TOGGLES = [...VISUAL_TOGGLES, "nativeLayout"];
  const HEX_COLOR = /^#[a-f\d]{6}$/i;
  const MAX_IMAGE_INPUT = 18 * 1024 * 1024;
  const MAX_IMAGE_DATA = 1_400_000;
  const THEME_ID = "aura-immersive";
  const IDLE_DELAY = 3600;
  const PLAYER_FALLBACK_DELAY = 500;
  const PROGRESS_UPDATE_INTERVAL = 50;
  const MAX_LYRICS_OFFSET = 5000;
  const MAX_VIDEO_OFFSET = 300_000;
  const MAX_SAVED_OFFSETS = 60;
  const TRACK_URI = /^spotify:track:[a-z\d]{1,22}$/i;

  const MESSAGES = {
    settings: ["Ajustes", "Settings", "Ayarlar"],
    focusMode: ["Modo Foco", "Focus mode", "Odak modu"],
    session: ["Sessão", "Session", "Oturum"],
    sessionTitle: ["Minha sessão", "My session", "Oturumum"],
    heard: ["Tempo ouvido", "Listening time", "Dinleme süresi"],
    heardTracks: ["Faixas", "Tracks", "Parçalar"],
    heardArtists: ["Artistas", "Artists", "Sanatçılar"],
    ranking: ["Mais ouvidas nesta sessão", "Most played this session", "Bu oturumda en çok dinlenenler"],
    emptyJourney: ["Toque uma música para começar.", "Play a song to get started.", "Başlamak için bir şarkı çal."],
    journeyTracking: ["Contar nesta sessão", "Track this session", "Bu oturumu takip et"],
    journeyHint: ["O histórico é apagado ao fechar ou recarregar o Spotify.", "History clears when you quit or reload Spotify.", "Spotify kapatıldığında veya yeniden yüklendiğinde geçmiş silinir."],
    clearJourney: ["Limpar histórico", "Clear history", "Geçmişi temizle"],
    confirmClear: ["Confirmar limpeza", "Confirm reset", "Silme işlemini onayla"],
    sleepHint: ["O volume diminui nos últimos 30 segundos. A música pausa e o volume volta ao nível anterior.", "Volume fades over the last 30 seconds. Playback pauses and the original volume returns.", "Son 30 saniyede ses azalır. Müzik duraklatılır ve ses eski düzeyine döner."],
    sleepStart: ["Iniciar temporizador", "Start timer", "Zamanlayıcıyı başlat"],
    sleepStop: ["Cancelar temporizador", "Cancel timer", "Zamanlayıcıyı iptal et"],
    sleepMinutes: ["Minutos", "Minutes", "Dakika"],
    sleepActive: ["Pausa programada", "Pause scheduled", "Duraklatma planlandı"],
    sleepUnconfirmed: ["Não consegui confirmar a pausa. O volume não foi restaurado.", "Pause unconfirmed. Volume was not restored.", "Duraklatma doğrulanamadı. Ses düzeyi geri yüklenmedi."],
    sleepDone: ["Tempo esgotado. Música pausada.", "Time’s up. Playback paused.", "Süre doldu. Müzik duraklatıldı."],
    sleepCancelled: ["Temporizador cancelado.", "Timer cancelled.", "Zamanlayıcı iptal edildi."],
    sleepDevice: ["O temporizador só funciona no dispositivo local.", "The timer works on this device only.", "Zamanlayıcı yalnızca bu cihazda çalışır."],
    leaveFocus: ["Sair do foco", "Exit focus", "Odaktan çık"],
    mini: ["Mini Player", "Mini player", "Mini oynatıcı"],
    floatMini: ["Destacar em outra janela", "Pop out player", "Ayrı pencerede aç"],
    miniUnavailable: ["A janela separada não está disponível neste Spotify.", "This Spotify client cannot open a separate window.", "Bu Spotify sürümünde ayrı pencere açılamıyor."],
    closeMini: ["Fechar Mini Player", "Close mini player", "Mini oynatıcıyı kapat"],
    sceneName: ["Nome da cena", "Scene name", "Sahne adı"],
    sceneSave: ["Salvar visual", "Save look", "Görünümü kaydet"],
    sceneApply: ["Aplicar", "Apply", "Uygula"],
    sceneRemove: ["Excluir", "Delete", "Sil"],
    sceneConfirm: ["Confirmar exclusão", "Confirm deletion", "Silmeyi onayla"],
    sceneReplace: ["Substituir cenas", "Replace scenes", "Sahneleri değiştir"],
    sceneDamaged: ["Não foi possível ler as cenas. Confirme para substituir os dados danificados pelo visual atual.", "Couldn’t read scenes. Confirm to replace the damaged data with the current look.", "Sahneler okunamadı. Bozuk verileri geçerli görünümle değiştirmek için onaylayın."],
    sceneDuplicate: ["Esse nome já está em uso.", "That name is already taken.", "Bu ad zaten kullanımda."],
    sceneLimit: ["Exclua uma cena para salvar outra.", "Delete a scene to make room.", "Yer açmak için bir sahne sil."],
    sceneApplied: ["Cena aplicada", "Scene applied", "Sahne uygulandı"],
    sceneSaved: ["Cena salva", "Scene saved", "Sahne kaydedildi"],
    sceneDeleted: ["Cena excluída", "Scene deleted", "Sahne silindi"],
    scenesHint: ["Salve o fundo, as cores, as fontes e os efeitos deste visual.", "Save the background, colors, fonts and effects of this look.", "Arka planı, renkleri, yazı tiplerini ve efektleri kaydet."],
    cinema: ["Modo cinema", "Cinema mode", "Sinema modu"],
    vinyl: ["Voltar ao vinil", "Back to vinyl", "Plağa dön"],
    loadingVideo: ["Abrindo videoclipe…", "Opening music video…", "Video klip açılıyor…"],
    videoError: ["O Spotify não conseguiu abrir o clipe. Tente novamente.", "Spotify couldn't open the music video. Try again.", "Spotify video klibi açamadı. Tekrar dene."],
    exit: ["Sair", "Exit", "Çık"],
    exitImmersive: ["Sair do modo imersivo", "Exit immersive mode", "Sürükleyici moddan çık"],
    searchSpotify: ["Buscar no Spotify", "Search Spotify", "Spotify'da ara"],
    searchCatalog: ["Buscar músicas, artistas e álbuns", "Search songs, artists, and albums", "Şarkı, sanatçı ve albüm ara"],
    navigation: ["Navegação do AURA", "AURA navigation", "AURA gezinme menüsü"],
    nowPlaying: ["Reprodução", "Now playing", "Şimdi çalıyor"],
    lyrics: ["Letras", "Lyrics", "Şarkı sözleri"],
    library: ["Biblioteca", "Library", "Kitaplığın"],
    likedSongs: ["Músicas curtidas", "Liked Songs", "Beğenilen Şarkılar"],
    songCount: ["músicas", "songs", "şarkı"],
    singleSong: ["música", "song", "şarkı"],
    libraryItems: ["itens", "items", "öğe"],
    tracksHeading: ["Faixas", "Tracks", "Parçalar"],
    libraryItem: ["item", "item", "öğe"],
    all: ["Tudo", "All", "Tümü"],
    albums: ["Álbuns", "Albums", "Albümler"],
    playlists: ["Playlists", "Playlists", "Çalma listeleri"],
    albumType: ["Álbum", "Album", "Albüm"],
    playlistType: ["Playlist", "Playlist", "Çalma listesi"],
    folderType: ["Pasta", "Folder", "Klasör"],
    catalogLoading: ["Carregando…", "Loading…", "Yükleniyor…"],
    catalogEmpty: ["Nada por aqui.", "Nothing here yet.", "Burada henüz bir şey yok."],
    catalogError: ["Não foi possível carregar esta lista.", "Couldn't load this list.", "Bu liste yüklenemedi."],
    previousPage: ["Página anterior", "Previous page", "Önceki sayfa"],
    nextPage: ["Próxima página", "Next page", "Sonraki sayfa"],
    queueAndLyrics: ["Fila e letra", "Queue and lyrics", "Çalma sırası ve şarkı sözleri"],
    upNext: ["A seguir", "Up next", "Sıradakiler"],
    playbackQueue: ["Fila de reprodução", "Playback queue", "Çalma sırası"],
    addedToQueue: ["Adicionadas à fila", "Added to queue", "Sıraya eklenenler"],
    comingUp: ["Em seguida", "Coming up", "Ardından"],
    upcomingTracks: ["Próximas faixas", "Upcoming tracks", "Sonraki parçalar"],
    lyricsHeading: ["Letra", "Lyrics", "Şarkı sözleri"],
    retry: ["Tentar novamente", "Try again", "Tekrar dene"],
    trackLyrics: ["Letra da faixa", "Song lyrics", "Parçanın sözleri"],
    playbackControls: ["Controles de reprodução", "Playback controls", "Oynatma kontrolleri"],
    likeTrack: ["Curtir faixa", "Like track", "Parçayı beğen"],
    shuffle: ["Modo aleatório", "Shuffle", "Karışık çal"],
    previousTrack: ["Faixa anterior", "Previous track", "Önceki parça"],
    play: ["Reproduzir", "Play", "Çal"],
    nextTrack: ["Próxima faixa", "Next track", "Sonraki parça"],
    repeatOff: ["Repetição desligada", "Repeat off", "Tekrar kapalı"],
    trackPosition: ["Posição na faixa", "Track position", "Parçadaki konum"],
    mute: ["Silenciar", "Mute", "Sesi kapat"],
    back: ["Voltar", "Back", "Geri"],
    sceneAndColor: ["Cena e cor", "Scene and color", "Sahne ve renk"],
    chooseImage: ["Escolher imagem", "Choose image", "Görsel seç"],
    useAlbumCover: ["Usar capa do álbum", "Use album cover", "Albüm kapağını kullan"],
    dimming: ["Escurecimento", "Dimming", "Karartma"],
    panelTransparency: ["Transparência dos painéis", "Panel transparency", "Panel saydamlığı"],
    accentColor: ["Cor de destaque", "Accent color", "Vurgu rengi"],
    fromAlbumCover: ["Da capa", "From album cover", "Albüm kapağından"],
    chooseAccent: ["Escolher cor de destaque", "Choose accent color", "Vurgu rengini seç"],
    composition: ["Composição", "Layout", "Düzen"],
    depth: ["Profundidade 3D e brilho decorativo", "3D depth and glow", "3B derinlik ve parıltı"],
    recordSize: ["Tamanho do disco", "Record size", "Plak boyutu"],
    typography: ["Tipografia", "Typography", "Tipografi"],
    titleFont: ["Fonte do título", "Title font", "Başlık yazı tipi"],
    titleScale: ["Tamanho do título", "Title size", "Başlık boyutu"],
    fontUnavailable: ["Fonte indisponível. Usando Georgia.", "Font unavailable. Using Georgia.", "Yazı tipi kullanılamıyor. Georgia seçildi."],
    modern: ["Modernas", "Modern", "Modern"],
    retro: ["Retrô", "Retro", "Retro"],
    urban: ["Urbanas", "Urban", "Şehir"],
    signature: ["Manuscritas", "Signature", "El yazısı"],
    classic: ["Clássicas", "Classic", "Klasik"],
    clock: ["Relógio", "Clock", "Saat"],
    sideQueue: ["Fila lateral", "Queue sidebar", "Yan panelde çalma sırası"],
    effects: ["Efeitos", "Effects", "Efektler"],
    reduceMotion: ["Reduzir movimento", "Reduce motion", "Hareketi azalt"],
    autoHide: ["Recolher controles", "Auto-hide controls", "Kontrolleri otomatik gizle"],
    lyricsPosition: ["Posição", "Position", "Konum"],
    sidePanel: ["Painel lateral", "Side panel", "Yan panel"],
    centerPanel: ["Painel central", "Center panel", "Orta panel"],
    belowRecord: ["Abaixo do disco", "Below the record", "Plağın altında"],
    textSize: ["Tamanho do texto", "Text size", "Metin boyutu"],
    lyricsDelay: ["Atraso padrão (ms)", "Default delay (ms)", "Varsayılan gecikme (ms)"],
    reset: ["Zerar", "Reset", "Sıfırla"],
    lyricsOffsetHelp: ["Valores positivos fazem a letra aparecer mais tarde.", "Positive values make lyrics appear later.", "Pozitif değerler şarkı sözlerinin daha geç görünmesini sağlar."],
    trackTiming: ["Sincronia desta faixa", "Timing for this track", "Bu parçanın zamanlaması"],
    earlierLyrics: ["Adiantar a letra em 0,1 s", "Show lyrics 0.1 s earlier", "Sözleri 0,1 sn erken göster"],
    laterLyrics: ["Atrasar a letra em 0,1 s", "Show lyrics 0.1 s later", "Sözleri 0,1 sn geç göster"],
    resetTrackTiming: ["Voltar ao atraso padrão", "Restore the default delay", "Varsayılan gecikmeye dön"],
    syncVerse: ["1º verso agora", "First line now", "İlk dize şimdi"],
    syncVerseHelp: ["Clique quando ouvir o primeiro verso. O ajuste vale só para este clipe.", "Click when you hear the first line. This adjusts only this video.", "İlk dizeyi duyduğunda tıkla. Yalnızca bu video ayarlanır."],
    keyboardShortcut: ["Atalho de teclado", "Keyboard shortcut", "Klavye kısayolu"],
    modifierKeys: ["Teclas modificadoras", "Modifier keys", "Değiştirici tuşlar"],
    shortcutLetter: ["Letra do atalho", "Shortcut letter", "Kısayol harfi"],
    spotifyWindow: ["Janela normal do Spotify", "Spotify desktop layout", "Spotify pencere görünümü"],
    floatingPanels: ["Layout em painéis", "Floating panels", "Yüzen paneller"],
    resetVisual: ["Restaurar visual do AURA", "Reset AURA appearance", "AURA görünümünü sıfırla"],
    imageSizeError: ["Escolha uma imagem de até 18 MiB.", "Choose an image up to 18 MiB.", "En fazla 18 MiB boyutunda bir görsel seç."],
    imageOpenError: ["Não foi possível abrir a imagem. Escolha um JPG, PNG, WebP, AVIF ou BMP.", "Could not open the image. Choose a JPG, PNG, WebP, AVIF, or BMP.", "Görsel açılamadı. JPG, PNG, WebP, AVIF veya BMP biçiminde bir dosya seç."],
    untitledTrack: ["Faixa sem título", "Untitled track", "Adsız parça"],
    noSelectedTrack: ["Nenhuma faixa selecionada", "No track selected", "Parça seçilmedi"],
    noTrack: ["Nenhuma faixa", "No track", "Parça yok"],
    immersiveMode: ["Modo imersivo", "Immersive mode", "Sürükleyici mod"],
    timeSeparator: [" de ", " of ", " / "],
    buffering: ["Carregando", "Loading", "Yükleniyor"],
    playing: ["Em reprodução", "Playing", "Çalıyor"],
    paused: ["Em pausa", "Paused", "Duraklatıldı"],
    pause: ["Pausar", "Pause", "Duraklat"],
    repeatTrack: ["Repetir faixa", "Repeat track", "Parçayı tekrarla"],
    repeatQueue: ["Repetir fila", "Repeat queue", "Çalma sırasını tekrarla"],
    unlikeTrack: ["Remover das músicas curtidas", "Remove from Liked Songs", "Beğenilen Şarkılar'dan kaldır"],
    unmute: ["Reativar som", "Unmute", "Sesi aç"],
    emptyQueue: ["Nenhuma próxima faixa na fila.", "No upcoming tracks.", "Sırada başka parça yok."],
    queueUnavailable: ["A fila está indisponível.", "Queue unavailable.", "Çalma sırası kullanılamıyor."],
    localImageActive: ["Imagem local em uso", "Using a local image", "Yerel görsel kullanılıyor"],
    albumCoverActive: ["Capa do álbum em uso", "Using album cover", "Albüm kapağı kullanılıyor"],
    saveError: ["Não foi possível salvar os ajustes no Spotify.", "Could not save settings in Spotify.", "Ayarlar Spotify'a kaydedilemedi."],
    loadingLyrics: ["Carregando letras…", "Loading lyrics…", "Şarkı sözleri yükleniyor…"],
    lyricsModuleError: ["O módulo de letras não pôde ser carregado.", "Could not load the lyrics module.", "Şarkı sözleri modülü yüklenemedi."],
    themeRequired: ["Ative o tema AURA After Hours para abrir o modo imersivo.", "Enable the AURA After Hours theme to open immersive mode.", "Sürükleyici modu açmak için AURA After Hours temasını etkinleştir."],
    playerError: ["O Spotify não conseguiu executar esse controle.", "Spotify could not complete this playback action.", "Spotify bu oynatma işlemini tamamlayamadı."],
    navigationError: ["Abra a Biblioteca ou a Busca pelos controles do Spotify.", "Open Your Library or Search using Spotify’s own controls.", "Kitaplığın'ı veya Ara bölümünü Spotify'ın kendi kontrollerinden aç."],
    preparingImage: ["Preparando imagem…", "Preparing image…", "Görsel hazırlanıyor…"],
    imageStillTooLarge: ["A imagem ficou grande demais. Escolha uma imagem menor.", "The image is too large. Choose a smaller image.", "Görsel çok büyük. Daha küçük bir görsel seç."],
    lyricsMissing: ["Letra indisponível para esta faixa.", "Lyrics are unavailable for this track.", "Bu parça için şarkı sözü bulunamadı."],
    lyricsMismatch: ["A letra encontrada não corresponde a esta versão da faixa.", "The lyrics do not match this version of the track.", "Bulunan sözler parçanın bu sürümüyle eşleşmiyor."],
    lyricsUnsupported: ["A busca de letras está disponível para músicas do catálogo.", "Lyrics lookup is available for songs in the Spotify catalog.", "Şarkı sözü araması yalnızca Spotify kataloğundaki şarkılarda kullanılabilir."],
    lyricsSourceUnavailable: ["A fonte de letras está indisponível agora.", "The lyrics provider is currently unavailable.", "Şarkı sözü sağlayıcısına şu anda ulaşılamıyor."],
    lyricsByWord: ["Por palavra", "Word synced", "Kelime kelime eşzamanlı"],
    lyricsBall: ["Bolinha de karaokê", "Karaoke ball", "Karaoke topu"],
    lyricsBallHint: ["Com sincronização por linha, os saltos são estimados.", "Jumps are estimated for line-synced lyrics.", "Satır eşzamanlı şarkı sözlerinde sıçramalar tahminidir."],
    lyricsByLine: ["Por linha", "Line synced", "Satır satır eşzamanlı"],
    lyricsUnsynced: ["Sem sincronização", "Unsynced", "Eşzamanlı değil"],
    lyricsInstrumental: ["Faixa instrumental", "Instrumental track", "Enstrümantal parça"],
    lyricsSearching: ["Buscando letra…", "Looking up lyrics…", "Şarkı sözleri aranıyor…"],
    lyricsEmpty: ["Toque uma faixa para ver a letra.", "Play a track to see its lyrics.", "Sözlerini görmek için bir parça çal."],
    volume: ["Volume", "Volume", "Ses düzeyi"],
    manualColor: ["Manual", "Manual", "Elle seç"],
  };

  const layout = (text) => `
    <div class="aura-background" aria-hidden="true">
      <img data-aura="background" alt="" referrerpolicy="no-referrer" hidden>
    </div>
    <div class="aura-shell" data-aura="shell">
      <header class="aura-header">
        <span class="aura-wordmark">AURA <span class="aura-edition">After Hours</span><span class="aura-cinema-label">${text.cinema}</span></span>
        <div class="aura-header-actions aura-chrome">
          <div class="aura-modes" data-aura="modes">
            <button type="button" data-aura="sessionButton" aria-expanded="false" aria-controls="aura-session" title="Music Journey · Sleep Mode" aria-label="${text.sessionTitle} · Music Journey · Sleep Mode" hidden>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 14.1A9 9 0 0 1 9.9 3.2a9 9 0 1 0 10.9 10.9Z"/><path d="M17 3v6m-3-3h6"/></svg>
              <span data-aura="sessionLabel">${text.session}</span>
            </button>
            <button type="button" data-aura="focusMode" aria-pressed="false" aria-label="${text.focusMode}" title="${text.focusMode}">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V5a1 1 0 0 1 1-1h4m6 0h4a1 1 0 0 1 1 1v4m0 6v4a1 1 0 0 1-1 1h-4m-6 0H5a1 1 0 0 1-1-1v-4"/><circle cx="12" cy="12" r="3.25"/></svg>
              <span>${text.focusMode}</span>
            </button>
            <button type="button" data-aura="miniButton" title="${text.mini}" aria-label="${text.mini}">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3"/><rect x="11" y="11" width="8" height="6" rx="1" fill="currentColor" stroke="none"/></svg>
              <span>${text.mini}</span>
            </button>
          </div>
          <button type="button" data-aura="settingsButton" aria-controls="aura-settings" aria-expanded="false"><span class="aura-icon" data-icon="settings" aria-hidden="true"></span>${text.settings}</button>
          <button type="button" data-aura="exit" class="aura-exit" aria-label="${text.exitImmersive}">${text.exit} <kbd aria-hidden="true">Esc</kbd></button>
        </div>
      </header>
      <div class="aura-stage" data-aura="stage">
        <div class="aura-wing aura-wing-left aura-glass">
          <form class="aura-search" data-aura="searchForm" role="search" aria-label="${text.searchSpotify}">
            <button type="submit" data-aura="search" aria-label="${text.searchSpotify}" title="${text.searchSpotify}"><span class="aura-icon" data-icon="search" aria-hidden="true"></span></button>
            <input type="search" data-aura="query" aria-label="${text.searchCatalog}" placeholder="${text.searchSpotify}" maxlength="120" autocomplete="off">
          </form>
          <nav class="aura-nav" aria-label="${text.navigation}">
            <button type="button" data-aura="now" aria-controls="aura-scene" aria-pressed="true"><span class="aura-icon" data-icon="album" aria-hidden="true"></span>${text.nowPlaying}</button>
            <button type="button" data-aura="lyricsButton" aria-controls="aura-lyrics" aria-expanded="false"><span class="aura-icon" data-icon="lyrics" aria-hidden="true"></span>${text.lyrics}</button>
            <button type="button" data-aura="library" aria-controls="aura-scene" aria-pressed="false"><span class="aura-icon" data-icon="library" aria-hidden="true"></span>${text.library}</button>
            <button type="button" data-aura="favorites" aria-controls="aura-scene" aria-pressed="false"><span class="aura-icon" data-icon="heart" aria-hidden="true"></span>${text.likedSongs}</button>
          </nav>
          <div class="aura-clock" data-aura="clock" hidden>
            <time data-aura="clockTime"></time>
            <span data-aura="clockDate"></span>
          </div>
        </div>
        <section id="aura-scene" class="aura-scene aura-glass" data-aura="scene" aria-labelledby="aura-title">
          <div class="aura-hero" data-aura="hero">
            <div class="aura-turntable" data-aura="turntable" aria-hidden="true">
              <div class="aura-record" data-aura="record">
                <div class="aura-disc">
                  <div class="aura-label"><img data-aura="cover" alt="" referrerpolicy="no-referrer" hidden></div>
                </div>
              </div>
            </div>
            <div class="aura-track">
              <p class="aura-playback-state" data-aura="state" hidden></p>
              <h1 id="aura-title" class="aura-title" data-aura="title" tabindex="-1" autofocus aria-live="polite"></h1>
              <p class="aura-artist" data-aura="artist" hidden></p>
              <p class="aura-album" data-aura="album" hidden></p>
              <button type="button" class="aura-cinema-open" data-aura="cinemaOpen" aria-controls="aura-cinema" hidden>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="4"/><path fill="currentColor" stroke="none" d="M10 8v8l6-4z"/></svg>
                ${text.cinema}
              </button>
              <p class="aura-cinema-error" data-aura="cinemaError" role="status" hidden>${text.videoError}</p>
            </div>
          </div>
          <div id="aura-cinema" data-aura="cinema" hidden>
            <div class="aura-screen" data-aura="screen">
              <span data-aura="videoStatus" role="status">${text.loadingVideo}</span>
            </div>
            <div class="aura-cinema-bar" data-aura="cinemaBar">
              <div class="aura-cinema-info">
                <strong id="aura-cinema-title" data-aura="cinemaTitle" dir="auto"></strong>
                <span data-aura="cinemaArtist" dir="auto"></span>
              </div>
              <button type="button" data-aura="cinemaLyrics" aria-controls="aura-lyrics" aria-expanded="false"><span class="aura-icon" data-icon="lyrics" aria-hidden="true"></span>${text.lyrics}</button>
              <button type="button" data-aura="cinemaBack"><span class="aura-icon" data-icon="album" aria-hidden="true"></span>${text.vinyl}</button>
            </div>
          </div>
          <div class="aura-catalog" data-aura="catalog" hidden>
            <div class="aura-catalog-bar">
              <div class="aura-catalog-banner" data-aura="catalogBanner" aria-hidden="true" hidden></div>
              <button type="button" data-aura="catalogBack" aria-label="${text.back}" title="${text.back}">‹</button>
              <span class="aura-release-kind" data-aura="releaseKind" hidden></span>
              <div class="aura-release-disc" data-aura="releaseDisc" aria-hidden="true" hidden>
                <div class="aura-release-rotor" data-aura="releaseRotor">
                  <div class="aura-release-print" data-aura="releasePrint"></div>
                  <div class="aura-release-center" data-aura="releaseCenter"></div>
                </div>
              </div>
              <span class="aura-record-case" aria-hidden="true"><span></span></span>
              <div class="aura-catalog-heading">
                <span data-aura="catalogInfo" hidden></span>
                <h1 class="aura-catalog-title" id="aura-catalog-title" data-aura="catalogTitle" tabindex="-1"></h1>
                <span data-aura="catalogCount" hidden></span>
              </div>
              <div class="aura-liked-art" data-aura="likedArt" aria-hidden="true" hidden>
                <span data-aura="likedCovers"></span>
                <span class="aura-icon" data-icon="heart-active"></span>
              </div>
              <div class="aura-catalog-filters" data-aura="catalogFilters" hidden>
                <button type="button" data-filter="all">${text.all}</button>
                <button type="button" data-filter="album">${text.albums}</button>
                <button type="button" data-filter="playlist">${text.playlists}</button>
              </div>
            </div>
            <div class="aura-release-heading" data-aura="releaseHeading" hidden>
              <strong>${text.tracksHeading}</strong>
              <span data-aura="releaseStats"></span>
            </div>
            <div class="aura-catalog-body" data-aura="catalogBody">
              <div class="aura-catalog-status" role="status" data-aura="catalogStatus"></div>
              <button type="button" data-aura="catalogRetry" hidden>${text.retry}</button>
              <div class="aura-catalog-list" data-aura="catalogList"></div>
            </div>
            <div class="aura-catalog-pages" data-aura="catalogPages" hidden>
              <button type="button" data-aura="catalogPrev" aria-label="${text.previousPage}" title="${text.previousPage}">‹</button>
              <span data-aura="catalogRange" aria-live="polite"></span>
              <button type="button" data-aura="catalogNext" aria-label="${text.nextPage}" title="${text.nextPage}">›</button>
            </div>
          </div>
        </section>
        <aside class="aura-wing aura-wing-right aura-glass" data-aura="side" aria-label="${text.queueAndLyrics}">
          <section class="aura-queue" data-aura="queue" aria-labelledby="aura-queue-title">
            <h2 id="aura-queue-title"><span class="aura-icon" data-icon="queue" aria-hidden="true"></span>${text.upNext}<span data-aura="queueCount" aria-hidden="true" hidden></span></h2>
            <p class="aura-queue-empty" data-aura="queueStatus" hidden></p>
            <div class="aura-queue-scroll" data-aura="queueScroll" role="region" aria-label="${text.playbackQueue}" tabindex="0" hidden>
              <div data-aura="queueManualGroup" hidden>
                <h3>${text.addedToQueue}</h3>
                <ol class="aura-queue-tracks" data-aura="queueManual"></ol>
              </div>
              <div data-aura="queueNextGroup" hidden>
                <h3 data-aura="queueNextHeading" hidden>${text.comingUp}</h3>
                <ol class="aura-queue-tracks" data-aura="queueTracks" aria-label="${text.upcomingTracks}"></ol>
              </div>
            </div>
          </section>
          <section id="aura-lyrics" class="aura-lyrics" data-aura="lyrics" aria-labelledby="aura-lyrics-title" hidden>
            <header class="aura-lyrics-header">
              <h2 id="aura-lyrics-title"><span class="aura-icon" data-icon="lyrics" aria-hidden="true"></span>${text.lyricsHeading}</h2>
              <p class="aura-lyrics-meta" data-lyrics="meta" hidden>
                <a data-lyrics="source" target="_blank" rel="noopener noreferrer"></a>
                <span data-lyrics="kind" hidden></span>
              </p>
            </header>
            <div class="aura-lyrics-timing" data-lyrics="timing" role="group" aria-label="${text.trackTiming}" hidden>
              <button type="button" data-aura="lyricsEarlier" aria-label="${text.earlierLyrics}" title="${text.earlierLyrics}">−</button>
              <button type="button" data-aura="resetTrackTiming" aria-label="${text.resetTrackTiming}" title="${text.resetTrackTiming}">
                <span data-aura="trackOffsetValue">0 s</span>
              </button>
              <button type="button" data-aura="lyricsLater" aria-label="${text.laterLyrics}" title="${text.laterLyrics}">+</button>
              <button type="button" data-aura="syncVerse" title="${text.syncVerseHelp}" hidden>${text.syncVerse}</button>
            </div>
            <p class="aura-lyrics-status" data-lyrics="status" role="status"></p>
            <button type="button" class="aura-lyrics-retry" data-lyrics="retry" hidden>${text.retry}</button>
            <div class="aura-lyrics-scroll" data-lyrics="scroll" role="region" aria-label="${text.trackLyrics}" tabindex="0" hidden></div>
          </section>
        </aside>
      </div>
      <footer class="aura-dock aura-glass aura-chrome" role="group" aria-label="${text.playbackControls}">
        <div class="aura-dock-track">
          <div class="aura-dock-cover" aria-hidden="true"><img data-aura="dockCover" alt="" referrerpolicy="no-referrer" hidden></div>
          <div class="aura-dock-labels">
            <span data-aura="dockTitle"></span>
            <span data-aura="dockArtist" hidden></span>
          </div>
          <button type="button" data-aura="like" aria-pressed="false" aria-label="${text.likeTrack}" title="${text.likeTrack}"><span class="aura-icon" data-aura="likeIcon" aria-hidden="true"></span></button>
        </div>
        <div class="aura-actions">
          <button type="button" data-aura="shuffle" aria-pressed="false" aria-label="${text.shuffle}" title="${text.shuffle}"><span class="aura-icon" data-icon="shuffle" aria-hidden="true"></span></button>
          <button type="button" data-aura="previous" aria-label="${text.previousTrack}" title="${text.previousTrack}"><span class="aura-icon" data-icon="skip-back" aria-hidden="true"></span></button>
          <button type="button" data-aura="play" class="aura-play" aria-label="${text.play}"><span class="aura-icon" data-aura="playIcon" aria-hidden="true"></span></button>
          <button type="button" data-aura="next" aria-label="${text.nextTrack}" title="${text.nextTrack}"><span class="aura-icon" data-icon="skip-forward" aria-hidden="true"></span></button>
          <button type="button" data-aura="repeat" aria-pressed="false" aria-label="${text.repeatOff}" title="${text.repeatOff}"><span class="aura-icon" data-aura="repeatIcon" aria-hidden="true"></span></button>
        </div>
        <div class="aura-timeline">
          <time data-aura="elapsed">0:00</time>
          <input class="aura-range" data-aura="seek" type="range" min="0" max="1000" value="0" aria-label="${text.trackPosition}" disabled>
          <time data-aura="duration">0:00</time>
        </div>
        <div class="aura-volume">
          <button type="button" data-aura="mute" aria-pressed="false" aria-label="${text.mute}" title="${text.mute}"><span class="aura-icon" data-aura="muteIcon" aria-hidden="true"></span></button>
          <input class="aura-range" data-aura="volume" type="range" min="0" max="100" value="0" aria-label="${text.volume}">
        </div>
        <p class="aura-player-error" data-aura="playerError" role="status"></p>
      </footer>
    </div>
    <section id="aura-settings" class="aura-settings" data-aura="settings" aria-labelledby="aura-settings-title" hidden>
      <div class="aura-settings-card aura-glass">
        <header class="aura-settings-header">
          <h2 id="aura-settings-title">${text.settings}</h2>
          <button type="button" data-aura="settingsBack">${text.back}</button>
        </header>
        <div class="aura-settings-grid">
          <fieldset class="aura-scenes">
            <legend>AURA Scenes</legend>
            <div class="aura-scene-editor">
              <input type="text" maxlength="32" data-aura="sceneName" autocomplete="off" placeholder="${text.sceneName}" aria-label="${text.sceneName}">
              <button type="button" data-aura="sceneSave">${text.sceneSave}</button>
            </div>
            <div data-aura="sceneList"></div>
            <p role="status" data-aura="sceneStatus">${text.scenesHint}</p>
          </fieldset>
          <fieldset>
            <legend>${text.sceneAndColor}</legend>
            <p data-aura="backgroundChoice"></p>
            <div class="aura-setting-options">
              <button type="button" data-aura="chooseImage">${text.chooseImage}</button>
              <button type="button" data-aura="useCover">${text.useAlbumCover}</button>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/bmp" data-aura="file" hidden>
            </div>
            <label class="aura-setting-slider">${text.dimming}<input class="aura-range" type="range" data-aura="dim" min="0" max="80" step="1"></label>
            <label class="aura-setting-slider">${text.panelTransparency}<input class="aura-range" type="range" data-aura="panelTransparency" min="0" max="100" step="1"></label>
            <div class="aura-setting-options">
              <label for="aura-color-mode">${text.accentColor}</label>
              <select id="aura-color-mode" data-aura="colorMode">
                <option value="album">${text.fromAlbumCover}</option>
                <option value="manual">${text.manualColor}</option>
              </select>
              <input type="color" data-aura="accent" aria-label="${text.chooseAccent}">
            </div>
          </fieldset>
          <fieldset>
            <legend>${text.effects}</legend>
            <div class="aura-setting-toggles">
              ${Object.entries(EFFECTS).map(([key, label]) =>
                `<label><input type="checkbox" data-aura="${key}">${label}</label>`).join("")}
            </div>
          </fieldset>
          <fieldset>
            <legend>${text.composition}</legend>
            <label class="aura-setting-slider">${text.depth}<input class="aura-range" type="range" data-aura="depth" min="0" max="100" step="1"></label>
            <label class="aura-setting-slider">${text.recordSize}<input class="aura-range" type="range" data-aura="discSize" min="70" max="116" step="1"></label>
            <div class="aura-setting-toggles">
              <label><input type="checkbox" data-aura="showClock">${text.clock}</label>
              <label><input type="checkbox" data-aura="showQueue">${text.sideQueue}</label>
              <label><input type="checkbox" data-aura="reduceMotion">${text.reduceMotion}</label>
              <label><input type="checkbox" data-aura="autoHide">${text.autoHide}</label>
            </div>
          </fieldset>
          <fieldset>
            <legend>${text.lyrics}</legend>
            <div class="aura-setting-options">
              <label><input type="checkbox" data-aura="lyricsBall">${text.lyricsBall}</label>
            </div>
            <p>${text.lyricsBallHint}</p>
            <div class="aura-setting-options">
              <label for="aura-lyrics-position">${text.lyricsPosition}</label>
              <select id="aura-lyrics-position" data-aura="lyricsPosition">
                <option value="side">${text.sidePanel}</option>
                <option value="below">${text.belowRecord}</option>
              </select>
            </div>
            <label class="aura-setting-slider">${text.textSize}<input class="aura-range" type="range" data-aura="lyricsSize" min="80" max="135" step="1"></label>
            <div class="aura-setting-options">
              <label for="aura-lyrics-offset">${text.lyricsDelay}</label>
              <input id="aura-lyrics-offset" type="number" min="-${MAX_LYRICS_OFFSET}" max="${MAX_LYRICS_OFFSET}" step="100" data-aura="lyricsOffset" aria-describedby="aura-lyrics-offset-help">
              <button type="button" data-aura="resetLyricsOffset">${text.reset}</button>
            </div>
            <p id="aura-lyrics-offset-help">${text.lyricsOffsetHelp}</p>
          </fieldset>
          <fieldset>
            <legend>${text.typography}</legend>
            <div class="aura-setting-options">
              <label for="aura-title-font">${text.titleFont}</label>
              <select id="aura-title-font" data-aura="titleFont">
                ${["modern", "retro", "urban", "signature", "classic"].map(group =>
                  `<optgroup label="${text[group]}">${TITLE_FONTS.filter(font => font.group === group)
                    .map(font => `<option value="${font.name}">${font.name}${font.style === "italic" ? " Italic" : ""}</option>`).join("")}</optgroup>`
                ).join("")}
              </select>
            </div>
            <div class="aura-type-preview"><span data-aura="titlePreview" dir="auto"></span></div>
            <label class="aura-setting-slider">
              <span>${text.titleScale}<span class="aura-type-percent" data-aura="titlePercent" aria-hidden="true"></span></span>
              <input class="aura-range" type="range" data-aura="titleScale" min="70" max="130" step="1">
            </label>
            <p data-aura="fontStatus" role="status"></p>
          </fieldset>
          <fieldset>
            <legend>${text.keyboardShortcut}</legend>
            <div class="aura-setting-options">
              <select data-aura="modifiers" aria-label="${text.modifierKeys}">
                <option value="ctrl-alt">Ctrl + Alt</option>
                <option value="ctrl-shift">Ctrl + Shift</option>
              </select>
              <span aria-hidden="true">+</span>
              <select data-aura="key" aria-label="${text.shortcutLetter}"></select>
            </div>
          </fieldset>
          <fieldset>
            <legend>${text.spotifyWindow}</legend>
            <div class="aura-setting-toggles">
              <label><input type="checkbox" data-aura="nativeLayout">${text.floatingPanels}</label>
            </div>
          </fieldset>
        </div>
        <footer class="aura-settings-footer">
          <button type="button" data-aura="resetVisual">${text.resetVisual}</button>
          <p data-aura="settingStatus" role="status"></p>
        </footer>
      </div>
    </section>`;

  function validatePreferences(value) {
    if (![1, 2, 3, DEFAULTS.version].includes(value?.version)) return { ...DEFAULTS };
    const { modifiers, key, background, lyricsOffsetMs, lyricsTrackOffsets } = value;
    const validOffset = (offset, limit = MAX_LYRICS_OFFSET) => Number.isSafeInteger(offset) && Math.abs(offset) <= limit;
    const offsets = lyricsTrackOffsets && typeof lyricsTrackOffsets === "object" ? Object.entries(lyricsTrackOffsets) : [];
    const visual = { ...VISUAL_DEFAULTS, ...NATIVE_DEFAULTS };
    for (const [setting, [min, max]] of Object.entries(VISUAL_RANGES)) {
      if (Number.isInteger(value[setting]) && value[setting] >= min && value[setting] <= max) visual[setting] = value[setting];
    }
    for (const setting of TOGGLES) {
      if (typeof value[setting] === "boolean") visual[setting] = value[setting];
    }
    return {
      ...visual,
      titleFont: TITLE_FONTS.some(font => font.name === value.titleFont) ? value.titleFont : VISUAL_DEFAULTS.titleFont,
      colorMode: value.colorMode === "manual" ? "manual" : VISUAL_DEFAULTS.colorMode,
      accent: typeof value.accent === "string" && HEX_COLOR.test(value.accent) ? value.accent.toLowerCase() : VISUAL_DEFAULTS.accent,
      lyricsPosition: value.lyricsPosition === "below" ? "below" : VISUAL_DEFAULTS.lyricsPosition,
      version: DEFAULTS.version,
      modifiers: modifiers === "ctrl-shift" ? modifiers : DEFAULTS.modifiers,
      key: typeof key === "string" && /^[A-Z]$/.test(key) ? key : DEFAULTS.key,
      background: typeof background === "string" &&
        background.length <= MAX_IMAGE_DATA &&
        /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(background) ? background : null,
      lyricsOffsetMs: validOffset(lyricsOffsetMs) ? lyricsOffsetMs : 0,
      lyricsTrackOffsets: Object.fromEntries(offsets.filter(([uri, offset]) => uri.startsWith("video:")
        ? TRACK_URI.test(uri.slice(6)) && validOffset(offset, MAX_VIDEO_OFFSET)
        : TRACK_URI.test(uri) && validOffset(offset)).slice(-MAX_SAVED_OFFSETS)),
    };
  }

  function loadPreferences(storage) {
    try {
      return validatePreferences(JSON.parse(storage.get(PREFERENCES_KEY)));
    } catch {
      return { ...DEFAULTS };
    }
  }

  async function encodeBackground(file, text) {
    if (file.size > MAX_IMAGE_INPUT) throw new Error(text.imageSizeError);
    const bitmap = await createImageBitmap(file).catch(() => {
      throw new Error(text.imageOpenError);
    });
    try {
      const scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d", { alpha: false });
      ctx.fillStyle = "#100e17";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const encoded = canvas.toDataURL("image/jpeg", .82);
      return encoded.length <= MAX_IMAGE_DATA ? encoded : canvas.toDataURL("image/jpeg", .62);
    } finally {
      bitmap.close();
    }
  }

  function artworkUrl(value) {
    if (typeof value !== "string") return "";
    const imageId = /^spotify:image:([a-f\d]{40})$/i.exec(value)?.[1];
    if (imageId) return "https://i.scdn.co/image/" + imageId;
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
    } catch {
      return "";
    }
  }

  function thumbnailArtwork(item) {
    return artworkUrl(item?.metadata?.image_small_url) || artworkUrl(item?.metadata?.image_url);
  }

  function trackDetails(item, text) {
    const meta = item?.metadata ?? {};
    const artists = Array.isArray(item?.artists) ? item.artists.map((artist) => artist?.name).filter(Boolean) : [];
    if (!artists.length) {
      for (const [key, value] of Object.entries(meta)) {
        if (/^artist_name(?::\d+)?$/.test(key) && typeof value === "string" && value) {
          artists.push(value);
        }
      }
    }
    const artwork = [
      meta.image_xlarge_url, meta.image_large_url, meta.image_url, meta.image_small_url,
      ...(Array.isArray(item?.images) ? item.images : []).map((image) => image?.url ?? image?.uri),
      ...(Array.isArray(item?.album?.images) ? item.album.images : []).map((image) => image?.url ?? image?.uri),
    ].map(artworkUrl).find(Boolean);
    return {
      title: item?.name || meta.title || (item ? text.untitledTrack : text.noSelectedTrack),
      artist: [...new Set(artists)].join(", ") || meta.album_artist_name || "",
      primaryArtist: item?.artists?.[0]?.name || meta.artist_name || artists[0] || meta.album_artist_name || "",
      album: item?.album?.name || meta.album_title || "",
      artwork: artwork ?? "",
    };
  }

  function showImage(image, source) {
    if (image.getAttribute("src") === (source || null)) return;
    image.hidden = true;
    if (source) image.src = source;
    else image.removeAttribute("src");
  }

  function readQueue(spicetify, state) {
    const origin = spicetify.Player.origin ?? spicetify.Platform.PlayerAPI;
    try {
      // No 1.3.9 a fila do player separa inserções manuais da sequência do álbum ou playlist.
      const queue = origin?.getQueue?.();
      if (Array.isArray(queue?.queued) && Array.isArray(queue?.nextUp)) {
        return { manual: queue.queued, next: queue.nextUp };
      }
    } catch { /* O player pode ainda estar se conectando ao dispositivo. */ }
    let tracks = state?.nextItems;
    if (!Array.isArray(tracks)) {
      try { tracks = spicetify.Queue?.nextTracks; }
      catch { return null; }
    }
    if (!Array.isArray(tracks)) return null;
    return {
      manual: tracks.filter((track) => track?.provider === "queue"),
      next: tracks.filter((track) => track?.provider !== "queue"),
    };
  }

  function observeQueue(spicetify, listener) {
    const origin = spicetify.Player.origin ?? spicetify.Platform.PlayerAPI;
    try {
      const events = origin?.getEvents?.();
      if (typeof events?.addListener !== "function" || typeof events?.removeListener !== "function") return;
      const stop = events.addListener("queue_update", listener);
      return typeof stop === "function" ? stop : () => events.removeListener("queue_update", listener);
    } catch { /* O ciclo de atualização do player também pode ler a fila. */ }
  }

  function mount(spicetify) {
    const locale = spicetify.Locale?.getLocale?.() || spicetify.Platform.Session?.locale ||
      document.documentElement.lang || "pt-BR";
    // A coluna segue a ordem das traduções em MESSAGES: português, inglês, turco.
    const [lang, column] = /^pt(?:[-_]|$)/i.test(locale) ? ["pt-BR", 0]
      : /^tr(?:[-_]|$)/i.test(locale) ? ["tr-TR", 2] : ["en", 1];
    const text = Object.fromEntries(Object.entries(MESSAGES).map(([key, values]) => [key, values[column]]));
    const immersiveLabel = "AURA After Hours · " + text.immersiveMode;
    const settingsLabel = "AURA After Hours · " + text.settings;
    const offsetFormat = new Intl.NumberFormat(lang, { maximumFractionDigits: 1, signDisplay: "exceptZero" });
    const player = spicetify.Player;
    // Player methods can become unavailable independently during a device switch.
    function readPlayer(method) {
      try { return player[method]?.(); }
      catch { return undefined; }
    }

    function readPlayerState() {
      try {
        const state = spicetify.Platform.PlayerAPI?.getState?.();
        // A null item means playback ended. A missing field can mean the API is still loading.
        if (state?.item !== undefined || state?.track !== undefined) return state;
      } catch { /* Spicetify keeps the last player update while the native API reconnects. */ }
      return player.data;
    }
    const trackFromState = (state) => state?.item ?? state?.track ?? null;
    const playbackId = (state) => state?.playbackId ?? state?.playback_id;
    const storage = spicetify.LocalStorage;
    const dialog = document.createElement("dialog");
    dialog.id = THEME_ID;
    dialog.lang = lang;
    dialog.setAttribute("aria-label", immersiveLabel);
    dialog.innerHTML = layout(text);
    document.body.append(dialog);

    const ui = Object.fromEntries([...dialog.querySelectorAll("[data-aura]")].map(
      (node) => [node.dataset.aura, node],
    ));
    const icons = spicetify.SVGIcons;
    const settingsIcon = icons?.settings ? "settings" :
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M10 2h4l.6 2.4 2.7 1.5 2.4-.7 2 3.5-1.8 1.8v3l1.8 1.8-2 3.5-2.4-.7-2.7 1.5L14 22h-4l-.6-2.4-2.7-1.5-2.4.7-2-3.5 1.8-1.8v-3L2.3 8.7l2-3.5 2.4.7 2.7-1.5Z"/>' +
      '<circle cx="12" cy="12" r="3.5"/></svg>';
    const iconFallbacks = {
      album: "◉", heart: "♡", "heart-active": "♥", library: "▥", lyrics: "♫", play: "▶", pause: "Ⅱ",
      queue: "≡", repeat: "↻", "repeat-once": "↻¹", search: "⌕", settings: "⚙", shuffle: "⤨",
      "skip-back": "⏮", "skip-forward": "⏭", volume: "◖", "volume-off": "◖×",
    };

    const iconTemplates = new Map();
    function drawIcon(node, name) {
      if (node.dataset.currentIcon === name) return;
      node.dataset.currentIcon = name;
      const body = icons?.[name];
      if (body) {
        let svg = iconTemplates.get(name);
        if (!svg) {
          const template = document.createElement("template");
          template.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">' + body + "</svg>";
          svg = template.content.firstElementChild;
          iconTemplates.set(name, svg);
        }
        node.replaceChildren(svg.cloneNode(true));
      } else node.textContent = iconFallbacks[name] ?? "";
    }

    for (const node of dialog.querySelectorAll("[data-icon]")) drawIcon(node, node.dataset.icon);
    for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") ui.key.add(new Option(letter, letter));
    for (const [button, suffix] of Object.entries({ like: "Heart", mute: "Mute", repeat: "Repeat", shuffle: "Shuffle" })) {
      ui[button].hidden = typeof player["toggle" + suffix] !== "function" || typeof player["get" + suffix] !== "function";
    }

    const lifetime = new AbortController();
    const eventOptions = { signal: lifetime.signal };
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const stacked = matchMedia("(max-width: 50rem)");
    const timeFormat = new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const navClock = document.createElement("time");
    navClock.className = "aura-nav-clock";
    const dateFormat = new Intl.DateTimeFormat(lang, { weekday: "short", day: "numeric", month: "long" });
    const palette = import("./node_modules/aura-native/ambient.mjs");
    let ambient, vinyl;
    let prefs = loadPreferences(storage);
    let current;
    let cover = "";
    let accentInput;
    let queueSnapshot;
    let stopQueue;
    let lyricsTrack = null;
    let lastAudio;
    let lyricsView;
    let lyricsModule;
    let lyricsTimer;
    let playing = false;
    let listening = false;
    let playerTimer;
    let progressTimer;
    let lastProgressSync = -Infinity;
    let lastPlayerEvent = 0;
    let lastExtras = -Infinity;
    let clockTimer;
    let pointerFrame;
    let pointerX;
    let pointerY;
    let idleTimer;
    let releaseTimer;
    let drag;
    let imageRequest = 0;
    let profileItem;
    let settingsButton;
    let settingsItem;
    let nativeLayout;
    let windowIdle = false;
    let immersiveMotion;
    let cinema;
    let lyricsBeforeCinema;
    let catalog;
    let catalogMode;
    let mini, scenes, session;
    const personalization = () => import("./node_modules/aura-native/personalization.mjs");

    const clamp = (value, max) => Math.min(max, Math.max(0, Number.isFinite(value) ? value : 0));
    const updateText = (node, text) => {
      if (node.textContent !== text) node.textContent = text;
    };

    function showControls() {
      clearTimeout(idleTimer);
      dialog.removeAttribute("data-idle");
      if ((prefs.autoHide || !ui.cinema.hidden) && dialog.open && playing && !document.hidden && ui.settings.hidden && !session?.visible && !catalogMode && !drag) {
        idleTimer = setTimeout(() => dialog.setAttribute("data-idle", ""), IDLE_DELAY);
      }
    }

    function paintRange(range, value, text) {
      if (range.valueAsNumber !== value) range.value = value;
      const min = Number(range.min);
      const fill = (value - min) / (Number(range.max) - min) * 100 + "%";
      if (range.style.getPropertyValue("--aura-level") !== fill) {
        range.style.setProperty("--aura-level", fill);
      }
      if (range.getAttribute("aria-valuetext") !== text) range.setAttribute("aria-valuetext", text);
    }

    let lastPosition = 0;
    let lastDuration = 0;

    function formatTime(ms) {
      try {
        const label = player.formatTime?.(ms);
        if (typeof label === "string") return label;
      } catch { /* The time labels can render before the formatter is ready. */ }
      const seconds = Math.floor(ms / 1000);
      return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    }

    function playbackDuration(state) {
      const duration = readPlayer("getDuration");
      if (Number.isFinite(duration)) return Math.max(0, duration);
      return Number.isFinite(state?.duration) ? Math.max(0, state.duration) : lastDuration;
    }

    function playbackPosition(state = readPlayerState()) {
      const position = state?.positionAsOfTimestamp;
      if (Number.isFinite(position) && (state.isPaused || state.is_paused || state.isBuffering || state.is_buffering)) {
        return position;
      }
      if (!Number.isFinite(position) || !Number.isFinite(state.timestamp)) {
        const progress = readPlayer("getProgress");
        if (Number.isFinite(progress)) return progress;
        return Number.isFinite(position) ? position : lastPosition;
      }
      const speed = Number.isFinite(state.speed) ? Math.max(0, state.speed) : 1;
      return position + Math.max(0, Date.now() - state.timestamp) * speed;
    }

    function timingKey() {
      return lyricsTrack?.video ? "video:" + lyricsTrack.uri : lyricsTrack?.uri;
    }

    function lyricsOffset() {
      return prefs.lyricsTrackOffsets[timingKey()] ?? prefs.lyricsOffsetMs;
    }

    function lyricsPosition(position) {
      if (ui.cinema.hidden || drag?.slider === ui.seek) return position;
      return cinema?.positionMs() ?? position;
    }

    // Wake at the next word or line boundary. Player events resync after seeks and pauses.
    function syncLyricsTime(position, speed) {
      clearTimeout(lyricsTimer);
      if (!ui.cinema.hidden && !ui.videoStatus.hidden) {
        lyricsView.updateTime(-1, 0);
        return;
      }
      const remaining = lyricsView.updateTime(lyricsPosition(position), lyricsOffset());
      const rate = Number.isFinite(speed) ? speed : 1;
      if (!listening || !playing || drag?.slider === ui.seek || rate <= 0 || !Number.isFinite(remaining)) return;
      lyricsTimer = setTimeout(onLyricsCue, Math.max(16, Math.ceil(remaining / rate)));
    }

    function onLyricsCue() {
      if (!listening || !playing || !dialog.open || document.hidden || ui.lyrics.hidden || drag?.slider === ui.seek) return;
      const state = readPlayerState();
      if (trackFromState(state)?.uri === current?.uri) {
        syncLyricsTime(playbackPosition(state), state?.speed);
      }
    }

    function paintProgress(state = readPlayerState(), position = playbackPosition(state)) {
      const duration = playbackDuration(state);
      lastDuration = duration;
      if (lyricsTrack && !lyricsTrack.video && duration &&
          (lastAudio?.uri !== lyricsTrack.uri || lastAudio?.durationMs !== duration)) {
        lastAudio = { ...lyricsTrack, durationMs: duration };
      }
      const elapsed = clamp(position, duration);
      if (drag?.slider !== ui.seek) lastPosition = elapsed;
      const elapsedLabel = formatTime(elapsed);
      const durationLabel = formatTime(duration);
      ui.seek.disabled = !current || duration <= 0;
      updateText(ui.elapsed, elapsedLabel);
      updateText(ui.duration, durationLabel);
      paintRange(ui.seek, duration ? Math.round(elapsed / duration * 1000) : 0, elapsedLabel + text.timeSeparator + durationLabel);
      if (lyricsView && !ui.lyrics.hidden && dialog.open && !document.hidden) {
        const offset = lyricsOffset();
        const limit = lyricsTrack?.video ? MAX_VIDEO_OFFSET : MAX_LYRICS_OFFSET;
        updateText(ui.trackOffsetValue, offsetFormat.format(offset / 1000) + " s");
        ui.resetTrackTiming.disabled = prefs.lyricsTrackOffsets[timingKey()] === undefined;
        ui.lyricsEarlier.disabled = offset <= -limit;
        ui.lyricsLater.disabled = offset >= limit;
        ui.syncVerse.hidden = ui.cinema.hidden || !lyricsTrack?.video || !ui.videoStatus.hidden;
        lyricsView.setTrack(lyricsTrack, duration);
        syncLyricsTime(elapsed, state?.speed);
      }
    }

    function paintVolume(level) {
      const value = Math.round(clamp(level, 1) * 100);
      paintRange(ui.volume, value, value + "%");
    }

    function immersiveActive() {
      return dialog.open && !dialog.hasAttribute("data-settings-only");
    }

    function syncProgress(forceExtras = false) {
      if (!listening || !immersiveActive() || document.hidden) return;
      clearTimeout(progressTimer);
      progressTimer = undefined;
      lastProgressSync = performance.now();
      const state = readPlayerState();
      const track = trackFromState(state);
      const changedTrack = current?.uri !== track?.uri;
      if (track !== current) syncTrack(track);
      syncPlayback(state);
      cinema?.sync(state);
      if (drag?.slider !== ui.seek || changedTrack) paintProgress(state);
      if (drag?.slider !== ui.volume) {
        const volume = readPlayer("getVolume");
        if (Number.isFinite(volume)) paintVolume(volume);
      }
      const now = performance.now();
      if (forceExtras || now - lastExtras >= PLAYER_FALLBACK_DELAY) {
        lastExtras = now;
        syncPlaybackButtons(state);
        if (!stopQueue) syncQueue(state);
      }
    }

    function syncPlayback(state) {
      const paused = state?.isPaused ?? state?.is_paused;
      const isPlaying = Boolean(current && (typeof paused === "boolean" ? !paused : readPlayer("isPlaying") ?? playing));
      const buffering = state?.isBuffering ?? state?.is_buffering;
      const shouldSpin = isPlaying && !buffering;
      const changed = playing !== shouldSpin;
      playing = shouldSpin;
      dialog.toggleAttribute("data-playing", playing);
      updateText(ui.state, isPlaying ? (buffering ? text.buffering : text.playing) : text.paused);
      const label = isPlaying ? text.pause : text.play;
      if (ui.play.title !== label) {
        ui.play.setAttribute("aria-label", label);
        ui.play.title = label;
        drawIcon(ui.playIcon, isPlaying ? "pause" : "play");
      }
      if (changed) {
        syncAmbient();
        showControls();
      }
    }

    function syncBackground() {
      dialog.toggleAttribute("data-local-background", Boolean(prefs.background));
      showImage(ui.background, prefs.background || cover);
    }

    async function accentForArtwork(source) {
      return (await (await palette).paletteForArtwork(source)).primary;
    }

    function syncAmbient() {
      ambient?.update({
        source: thumbnailArtwork(current) || cover,
        manual: prefs.colorMode === "manual" ? prefs.accent : null,
        enabled: prefs.ambientSync && immersiveActive() && !document.hidden && Boolean(current),
        reduced: windowIdle || prefs.reduceMotion || reducedMotion.matches, playing,
      });
    }

    function syncAccent() {
      const manual = prefs.colorMode === "manual";
      const source = manual ? prefs.accent : thumbnailArtwork(current) || cover;
      if (source === accentInput) return;
      accentInput = source;
      if (manual || !source) {
        dialog.style.setProperty("--aura-accent-color", source || VISUAL_DEFAULTS.accent);
        return;
      }
      void accentForArtwork(source).then((color) => {
        if (!lifetime.signal.aborted && accentInput === source) dialog.style.setProperty("--aura-accent-color", color);
      });
    }

    function syncPlaybackButtons(state) {
      if (!ui.shuffle.hidden) {
        const shuffle = state && readPlayer("getShuffle");
        if (shuffle != null) ui.shuffle.setAttribute("aria-pressed", String(Boolean(shuffle)));
      }
      const repeat = !ui.repeat.hidden && state ? readPlayer("getRepeat") : undefined;
      if (repeat != null) {
        const label = repeat === 2 ? text.repeatTrack : repeat === 1 ? text.repeatQueue : text.repeatOff;
        ui.repeat.setAttribute("aria-pressed", String(repeat === 1 || repeat === 2));
        ui.repeat.setAttribute("aria-label", label);
        ui.repeat.title = label;
        drawIcon(ui.repeatIcon, repeat === 2 ? "repeat-once" : "repeat");
      }
      const liked = !ui.like.hidden && current ? readPlayer("getHeart") : undefined;
      if (liked != null) {
        const label = liked ? text.unlikeTrack : text.likeTrack;
        ui.like.setAttribute("aria-pressed", String(liked));
        ui.like.setAttribute("aria-label", label);
        ui.like.title = label;
        drawIcon(ui.likeIcon, liked ? "heart-active" : "heart");
      }
      const muted = !ui.mute.hidden ? readPlayer("getMute") : undefined;
      if (muted != null) {
        const label = muted ? text.unmute : text.mute;
        ui.mute.setAttribute("aria-pressed", String(muted));
        ui.mute.setAttribute("aria-label", label);
        ui.mute.title = label;
        drawIcon(ui.muteIcon, muted ? "volume-off" : "volume");
      }
    }

    function queueTracks(tracks) {
      const occurrences = new Map();
      return tracks.filter((item) =>
        typeof item?.uri === "string" && item.uri && !/^spotify:(?:delimiter|separator)(?::|$)/.test(item.uri),
      ).map((item) => {
        const uid = item.uid || null;
        const id = uid || item.uri;
        const occurrence = (occurrences.get(id) ?? 0) + 1;
        occurrences.set(id, occurrence);
        const { title, artist, artwork } = trackDetails(item, text);
        return { uri: item.uri, uid, key: id + "#" + occurrence, title, artist, artwork };
      });
    }

    function sameRow(a, b) {
      return a?.key === b.key && a.uri === b.uri && a.uid === b.uid &&
        a.title === b.title && a.artist === b.artist && a.artwork === b.artwork;
    }

    function updateRows(list, items, previous, rowFor) {
      if (previous?.length === items.length && items.every((item, i) => sameRow(previous[i], item))) return previous;
      const old = new Map(previous?.map((item) => [item.key, item]));
      let arrival;
      for (const item of items) {
        const match = old.get(item.key);
        if (sameRow(match, item)) {
          item.row = match.row;
          old.delete(item.key);
        } else {
          item.row = rowFor(item);
          if (!match && list === ui.queueManual) arrival ??= item.row;
        }
      }
      // Remove expired rows first so advancing a long queue leaves the surviving nodes in place.
      for (const item of old.values()) item.row.remove();
      let cursor = list.firstElementChild;
      for (const { row } of items) {
        if (row === cursor) cursor = cursor.nextElementSibling;
        else list.insertBefore(row, cursor);
      }
      if (previous && ui.settings.hidden && immersiveMotion?.active()) {
        if (arrival) {
          const viewport = ui.queueScroll.getBoundingClientRect();
          const rect = arrival.getBoundingClientRect();
          if (rect.bottom > viewport.top && rect.top < viewport.bottom) immersiveMotion.reveal(arrival, { x: 12 });
        }
        if (items.length && items[0].row !== arrival && items[0].row !== previous[0]?.row &&
            ui.queueScroll.scrollTop === 0 && !list.parentElement.hidden) {
          immersiveMotion.reveal(items[0].row, { y: 10 });
        }
      }
      return items;
    }

    async function playQueuedTrack(origin, { uri, uid }) {
      const queue = readQueue(spicetify, readPlayerState());
      const isQueued = (item) => item?.uri === uri && (!uid || item.uid === uid);
      if (!queue || !(queue.manual.some(isQueued) || queue.next.some(isQueued))) {
        syncQueue();
        return;
      }
      await control(() => origin.skipToNext({ uri, uid }));
    }

    function syncQueue(state) {
      if (!listening || !immersiveActive() || document.hidden || ui.queue.hidden) return;
      const queue = readQueue(spicetify, state ?? readPlayerState());
      const manual = queueTracks(queue?.manual ?? []);
      const next = queueTracks(queue?.next ?? []);
      const status = manual.length || next.length ? "" :
        queue ? text.emptyQueue : text.queueUnavailable;
      const origin = player.origin ?? spicetify.Platform.PlayerAPI;
      const canPlayQueuedTrack = typeof origin?.skipToNext === "function";
      if (queueSnapshot && (queueSnapshot.canPlay !== canPlayQueuedTrack || queueSnapshot.origin !== origin)) {
        ui.queueManual.replaceChildren();
        ui.queueTracks.replaceChildren();
        queueSnapshot = undefined;
      }
      if (!queueSnapshot || queueSnapshot.status !== status ||
          queueSnapshot.manual.length !== manual.length || queueSnapshot.next.length !== next.length) {
        updateText(ui.queueStatus, status);
        ui.queueStatus.hidden = !status;
        ui.queueCount.hidden = Boolean(status);
        updateText(ui.queueCount, String(manual.length + next.length));
        ui.queueScroll.hidden = Boolean(status);
        ui.queueManualGroup.hidden = !manual.length;
        ui.queueNextGroup.hidden = !next.length;
        ui.queueNextHeading.hidden = !manual.length;
      }
      const rowFor = (item) => {
        const { title, artist, artwork } = item;
        const row = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "aura-queue-track";
        button.disabled = !canPlayQueuedTrack;
        button.setAttribute("aria-label", text.play + " " + (artist ? title + " · " + artist : title));
        button.addEventListener("click", () => playQueuedTrack(origin, item));
        const cover = document.createElement("span");
        cover.className = "aura-queue-cover";
        if (artwork) {
          const image = new Image();
          image.alt = "";
          image.referrerPolicy = "no-referrer";
          image.decoding = "async";
          image.loading = "lazy";
          image.addEventListener("error", () => image.remove(), { once: true });
          image.src = artwork;
          cover.append(image);
        }
        const details = document.createElement("span");
        details.className = "aura-queue-labels";
        details.title = artist ? title + " · " + artist : title;
        const name = document.createElement("strong");
        name.textContent = title;
        details.append(name);
        if (artist) {
          const byline = document.createElement("span");
          byline.textContent = artist;
          details.append(byline);
        }
        button.append(cover, details);
        if (canPlayQueuedTrack) {
          const play = document.createElement("span");
          play.className = "aura-icon aura-queue-play";
          play.setAttribute("aria-hidden", "true");
          drawIcon(play, "play");
          button.append(play);
        }
        row.append(button);
        return row;
      };
      queueSnapshot = {
        status, origin, canPlay: canPlayQueuedTrack,
        manual: updateRows(ui.queueManual, manual, queueSnapshot?.manual, rowFor),
        next: updateRows(ui.queueTracks, next, queueSnapshot?.next, rowFor),
      };
    }

    let selectedFont;
    let titleFace;
    const systemFont = TITLE_FONTS.find(font => font.system);
    function useTitleFont(font) {
      dialog.style.setProperty("--aura-title-family", font.system ? "Georgia" : '"AURA ' + font.name + '"');
      dialog.style.setProperty("--aura-title-spacing", (font.spacing ?? 0) + "em");
      dialog.style.setProperty("--aura-title-metric", font.scale ?? 1);
      scheduleTitleFit();
    }

    async function syncTitleFont(retry = false) {
      if (!dialog.open) return;
      if (selectedFont === prefs.titleFont && !(retry && ui.fontStatus.textContent)) return;
      selectedFont = prefs.titleFont;
      const font = TITLE_FONTS.find(item => item.name === selectedFont);
      updateText(ui.fontStatus, "");
      if (titleFace) document.fonts.delete(titleFace);
      titleFace = null;
      useTitleFont(systemFont);
      if (font.system) return;
      const slug = font.name.toLowerCase().replaceAll(" ", "-");
      const cut = (font.weight ?? 400) + "-" + (font.style ?? "normal");
      const url = "https://cdn.jsdelivr.net/npm/@fontsource/" + slug + "@" + (font.version ?? "5.3.1") +
        "/files/" + slug + "-latin-" + cut + ".woff2";
      const face = new FontFace("AURA " + font.name, 'url("' + url + '")');
      titleFace = face;
      try {
        await face.load();
        if (titleFace !== face || lifetime.signal.aborted) return;
        document.fonts.add(face);
        useTitleFont(font);
      } catch {
        if (titleFace === face && !lifetime.signal.aborted) updateText(ui.fontStatus, text.fontUnavailable);
      }
    }

    function previewTrack() {
      const track = trackFromState(readPlayerState());
      const title = track ? trackDetails(track, text).title : "AURA After Hours";
      updateText(ui.titlePreview, title);
      ui.titlePreview.title = title;
    }

    // Fit the actual typeface and available column, including the narrower
    // lyrics layout. Keep the player event loop free of layout measurements.
    let titleWidth;
    let titleFrame;
    function fitTitle() {
      titleFrame = undefined;
      const title = ui.title;
      titleWidth = title.clientWidth;
      if (!titleWidth) return;
      title.style.removeProperty("font-size");
      title.removeAttribute("data-overflow");
      const style = getComputedStyle(title);
      const max = parseFloat(style.fontSize);
      const leading = parseFloat(style.lineHeight) / max;
      const min = Math.min(max, 22);
      const lines = title.textContent.length <= 34 ? 2 : 3;
      const fits = (size) => title.scrollWidth <= titleWidth + 1 &&
        title.scrollHeight <= Math.ceil(size * leading * lines) + 1;
      if (fits(max)) return;
      // A fractional upper bound can leave floor((low + high) / 2) at low forever.
      let low = min;
      let high = Math.ceil(max);
      while (high - low > 1) {
        const size = Math.floor((low + high) / 2);
        title.style.fontSize = size + "px";
        if (fits(size)) low = size;
        else high = size;
      }
      title.style.fontSize = low + "px";
      title.toggleAttribute("data-overflow", !fits(low));
    }
    function scheduleTitleFit() {
      titleFrame ??= requestAnimationFrame(fitTitle);
    }
    const titleSize = new ResizeObserver(() => {
      if (ui.title.clientWidth !== titleWidth) scheduleTitleFit();
    });
    titleSize.observe(ui.title);
    lifetime.signal.addEventListener("abort", () => {
      if (titleFace) document.fonts.delete(titleFace);
      titleSize.disconnect();
      cancelAnimationFrame(titleFrame);
    }, { once: true });

    function syncTrack(track) {
      const changedTrack = current?.uri !== track?.uri;
      if (changedTrack) endLaunch();
      const animateTrack = Boolean(changedTrack && current && track && ui.settings.hidden && ui.cinema.hidden);
      if (changedTrack) lastPosition = lastDuration = 0;
      current = track;
      const { title, artist, album, artwork, primaryArtist } = trackDetails(current, text);
      if (changedTrack || cover !== artwork) vinyl?.cancel();
      const exchanged = animateTrack && !windowIdle && !catalogMode && prefs.vinylExchange && !prefs.reduceMotion &&
        !reducedMotion.matches && !dialog.hasAttribute("data-lyrics-spotlight") &&
        vinyl?.exchange({ previous: cover, next: artwork });
      const video = current?.mediaType === "video";
      const audioUri = video && current.metadata?.["save_track.uri"];
      let audio;
      if (TRACK_URI.test(audioUri) && audioUri !== current.uri) {
        audio = lastAudio?.uri === audioUri ? lastAudio : { uri: audioUri };
      }
      lyricsTrack = current ? { uri: current.uri, title: current.name || current.metadata?.title || "",
        artist, primaryArtist, album, video, audio } : null;
      if (ui.title.textContent !== title) {
        updateText(ui.title, title);
        ui.title.title = title;
        scheduleTitleFit();
      }
      updateText(ui.cinemaTitle, title);
      updateText(ui.cinemaArtist, artist);
      updateText(ui.dockTitle, current ? title : text.noTrack);
      updateText(ui.artist, artist);
      updateText(ui.dockArtist, artist);
      updateText(ui.album, album);
      ui.artist.hidden = !artist;
      ui.dockArtist.hidden = !artist;
      ui.album.hidden = !album;
      ui.state.hidden = !current;
      ui.previous.disabled = ui.play.disabled = ui.next.disabled = ui.like.disabled =
        ui.shuffle.disabled = ui.repeat.disabled = !current;
      cover = artwork;
      showImage(ui.cover, cover);
      showImage(ui.dockCover, cover);
      syncAmbient();
      syncAccent();
      syncBackground();
      if (changedTrack) {
        showControls();
        catalog?.markCurrent();
      }
      if (animateTrack && !catalogMode && !exchanged && !dialog.hasAttribute("data-lyrics-spotlight")) {
        immersiveMotion?.wave(ui.record, 310);
        immersiveMotion?.reveal(ui.record, { zoom: .965 });
        immersiveMotion?.reveal(ui.title.parentElement, { y: 9, delay: 35 });
        immersiveMotion?.reveal(ui.dockTitle.parentElement, { x: 6 });
      }
    }

    const playerEvents = ["songchange", "onplaypause", "onprogress"];

    function onPlayerEvent(event) {
      lastPlayerEvent = performance.now();
      if (event?.type !== "onprogress") {
        syncProgress(true);
        if (stopQueue && event?.type === "songchange") syncQueue();
        return;
      }
      // Read the latest player state once for a burst of progress events.
      const delay = PROGRESS_UPDATE_INTERVAL - (lastPlayerEvent - lastProgressSync);
      // Paused playback can still seek, including within a video intro.
      if (!playing || delay <= 0) syncProgress();
      else progressTimer ??= setTimeout(syncProgress, delay);
    }

    function observePlayer() {
      syncClock();
      // Cinema can still be watched on a second monitor. Otherwise keep
      // the current screen intact and catch up once on return.
      const shouldListen = immersiveActive() && !document.hidden && (!windowIdle || !ui.cinema.hidden);
      if (!shouldListen) vinyl?.cancel();
      syncAmbient();
      if (shouldListen === listening) return;
      listening = shouldListen;
      for (const type of playerEvents) {
        if (listening) player.addEventListener(type, onPlayerEvent);
        else player.removeEventListener(type, onPlayerEvent);
      }
      if (listening) {
        stopQueue = observeQueue(spicetify, () => syncQueue());
        if (stopQueue) syncQueue();
        onPlayerEvent();
        playerTimer = setInterval(() => {
          if (performance.now() - lastPlayerEvent >= PLAYER_FALLBACK_DELAY) syncProgress();
        }, PLAYER_FALLBACK_DELAY);
      } else {
        stopQueue?.();
        stopQueue = undefined;
        clearInterval(playerTimer);
        clearTimeout(progressTimer);
        progressTimer = undefined;
        clearTimeout(lyricsTimer);
        playing = false;
        dialog.removeAttribute("data-playing");
        if (!immersiveActive()) lyricsView?.clear();
        clearTimeout(releaseTimer);
        drag = null;
        resetParallax();
        showControls();
      }
    }

    function syncClock() {
      clearTimeout(clockTimer);
      ui.clock.hidden = !prefs.showClock;
      if ((!immersiveActive() && !navClock.isConnected) || windowIdle || document.hidden || ui.clock.hidden) return;
      const date = new Date();
      const time = timeFormat.format(date);
      if (navClock.isConnected) updateText(navClock, time);
      if (immersiveActive()) {
        updateText(ui.clockTime, time);
        updateText(ui.clockDate, dateFormat.format(date));
      }
      clockTimer = setTimeout(syncClock, 60_000 - date.getTime() % 60_000 + 25);
    }

    function resetParallax() {
      cancelAnimationFrame(pointerFrame);
      pointerFrame = undefined;
      ui.turntable.style.removeProperty("--aura-drift-x");
      ui.turntable.style.removeProperty("--aura-drift-y");
    }

    function moveParallax(event) {
      if (event.pointerType !== "mouse" || windowIdle || reducedMotion.matches || prefs.reduceMotion || !prefs.depth ||
          !ui.settings.hidden || catalogMode || stacked.matches || dialog.querySelector(".aura-launch-flight")) return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (pointerFrame !== undefined) return;
      pointerFrame = requestAnimationFrame(() => {
        pointerFrame = undefined;
        const strength = prefs.depth / 100;
        const x = (pointerX / dialog.clientWidth - .5) * 15 * strength;
        const y = (pointerY / dialog.clientHeight - .5) * 11 * strength;
        ui.turntable.style.setProperty("--aura-drift-x", x.toFixed(2) + "px");
        ui.turntable.style.setProperty("--aura-drift-y", y.toFixed(2) + "px");
      });
    }

    function applyVisualRanges(visual) {
      dialog.style.setProperty("--aura-dim", visual.dim / 100);
      dialog.style.setProperty("--aura-effect", visual.depth / 100);
      dialog.style.setProperty("--aura-tilt", visual.depth * .2 + "deg");
      dialog.style.setProperty("--aura-disc-scale", visual.discSize / 100);
      dialog.style.setProperty("--aura-lyrics-scale", visual.lyricsSize / 100);
      const percent = visual.titleScale + "%";
      if (ui.titlePercent.textContent !== percent) {
        updateText(ui.titlePercent, percent);
        dialog.style.setProperty("--aura-title-scale", visual.titleScale / 100);
        scheduleTitleFit();
      }
      const clearGlass = visual.panelTransparency > 0;
      document.documentElement.style.setProperty("--aura-glass-amount", visual.panelTransparency / 100);
      document.documentElement.toggleAttribute("data-aura-clear-glass", clearGlass);
      dialog.toggleAttribute("data-aura-clear-glass", clearGlass);
      dialog.toggleAttribute("data-no-effects", visual.depth === 0);
    }

    function syncPanels() {
      const queueWasHidden = ui.queue.hidden;
      const below = ui.cinema.hidden && prefs.lyricsPosition === "below";
      const parent = below ? ui.scene : ui.side;
      if (ui.lyrics.parentElement !== parent) parent.append(ui.lyrics);
      const sideLyrics = !below && !ui.lyrics.hidden;
      ui.queue.hidden = dialog.hasAttribute("data-focus") || !ui.cinema.hidden || sideLyrics || !prefs.showQueue;
      ui.side.hidden = ui.queue.hidden && !sideLyrics;
      dialog.toggleAttribute("data-no-side", ui.side.hidden);
      dialog.toggleAttribute("data-side-lyrics", sideLyrics);
      const spotlight = sideLyrics && prefs.lyricsSpotlight && ui.cinema.hidden;
      dialog.toggleAttribute("data-lyrics-spotlight", spotlight);
      ui.side.setAttribute("aria-label", spotlight ? text.lyricsHeading : text.queueAndLyrics);
      if (!ui.cinema.hidden) cinema?.reposition();
      if (queueWasHidden && !ui.queue.hidden) syncQueue();
    }

    function syncSettings() {
      ui.modifiers.value = prefs.modifiers;
      ui.key.value = prefs.key;
      ui.lyricsOffset.value = prefs.lyricsOffsetMs;
      ui.resetLyricsOffset.disabled = prefs.lyricsOffsetMs === 0;
      ui.backgroundChoice.textContent = prefs.background ? text.localImageActive : text.albumCoverActive;
      ui.useCover.disabled = !prefs.background;
      ui.colorMode.value = prefs.colorMode;
      ui.accent.value = prefs.accent;
      ui.accent.disabled = prefs.colorMode !== "manual";
      ui.lyricsPosition.value = prefs.lyricsPosition;
      ui.lyricsPosition.options[0].textContent = prefs.lyricsSpotlight ? text.centerPanel : text.sidePanel;
      ui.titleFont.value = prefs.titleFont;
      syncTitleFont();
      for (const setting of TOGGLES) ui[setting].checked = prefs[setting];
      for (const setting of Object.keys(VISUAL_RANGES)) paintRange(ui[setting], prefs[setting], prefs[setting] + "%");
      dialog.toggleAttribute("data-reduced", prefs.reduceMotion);
      dialog.toggleAttribute("data-album-experience", prefs.albumExperience);
      catalog?.refreshEffects?.();
      vinyl?.cancel();
      syncAmbient();
      if (prefs.reduceMotion) {
        immersiveMotion?.clear();
        resetParallax();
      }
      applyVisualRanges(prefs);
      syncAccent();
      syncPanels();
      lyricsView?.resetLayout();
      syncClock();
    }

    function savePreferences(change) {
      const next = validatePreferences({ ...prefs, ...change });
      try {
        storage.set(PREFERENCES_KEY, JSON.stringify(next));
        prefs = next;
        ui.settingStatus.textContent = "";
      } catch {
        ui.settingStatus.textContent = text.saveError;
      }
      syncSettings();
      if (immersiveActive()) syncBackground();
      nativeLayout?.refresh();
      showControls();
      syncProgress(true);
      return prefs === next;
    }

    function hideCatalog() {
      if (!catalogMode) return;
      catalogMode = undefined;
      catalog?.clear();
      ui.catalog.hidden = true;
      ui.hero.hidden = false;
      ui.scene.setAttribute("aria-labelledby", ui.title.id);
      ui.library.setAttribute("aria-pressed", "false");
      ui.favorites.setAttribute("aria-pressed", "false");
      ui.now.setAttribute("aria-pressed", "true");
      if (dialog.open) {
        showControls();
        ui.title.focus({ preventScroll: true });
        immersiveMotion?.reveal(ui.hero, { x: -12, opacity: .72, duration: 320 });
      }
    }

    async function showCatalog(mode) {
      endLaunch();
      vinyl?.cancel();
      if (!ui.lyrics.hidden) toggleLyrics();
      resetParallax();
      catalogMode = mode;
      ui.hero.hidden = true;
      ui.catalog.hidden = false;
      ui.scene.setAttribute("aria-labelledby", ui.catalogTitle.id);
      ui.now.setAttribute("aria-pressed", "false");
      ui.library.setAttribute("aria-pressed", String(mode === "library"));
      ui.favorites.setAttribute("aria-pressed", String(mode === "favorites"));
      showControls();
      if (!catalog) {
        ui.catalogTitle.textContent = mode === "library" ? text.library : text.likedSongs;
        ui.catalogStatus.textContent = text.catalogLoading;
        try {
          const { createCatalog } = await import("./node_modules/aura-native/library.mjs");
          if (catalogMode !== mode || lifetime.signal.aborted || catalog) return;
          catalog = createCatalog({
            spicetify, ui, text, artworkUrl, drawIcon, formatTime, control, hideCatalog,
            motion: immersiveMotion,
            currentUri: () => current?.uri,
            reveal: (direction) => immersiveMotion?.reveal(ui.catalogList, {
              x: direction * 14, opacity: .68, duration: 310,
            }),
          });
        } catch {
          if (catalogMode === mode) ui.catalogStatus.textContent = text.catalogError;
          return;
        }
      }
      catalog.open(mode);
      if (stacked.matches) ui.scene.scrollIntoView({ block: "nearest" });
    }

    function setCinemaView(open) {
      if (open) session?.close(false);
      if (open) dialog.removeAttribute("data-focus");
      ui.modes.hidden = open;
      if (open) syncFocusButton();
      vinyl?.cancel();
      immersiveMotion?.clear();
      resetParallax();
      if (open) lyricsBeforeCinema = !ui.lyrics.hidden;
      dialog.toggleAttribute("data-cinema", open);
      ui.cinema.hidden = !open;
      if (windowIdle) observePlayer();
      ui.hero.hidden = open;
      ui.settingsButton.hidden = open;
      ui.scene.setAttribute("aria-labelledby", open ? "aura-cinema-title" : "aura-title");
      const lyrics = open || lyricsBeforeCinema;
      if (lyrics === ui.lyrics.hidden) toggleLyrics();
      else syncPanels();
      if (!dialog.open) return;
      showControls();
      if (open) {
        ui.cinemaBack.focus({ preventScroll: true });
        immersiveMotion?.reveal(ui.cinemaBar, { y: 12, duration: 420 });
      } else {
        (ui.cinemaOpen.hidden ? ui.title : ui.cinemaOpen).focus({ preventScroll: true });
        immersiveMotion?.reveal(ui.hero, { y: 10, zoom: .97 });
      }
    }

    function toggleLyrics() {
      endLaunch();
      vinyl?.cancel();
      hideCatalog();
      const open = ui.lyrics.hidden;
      ui.lyrics.hidden = !open;
      ui.lyricsButton.setAttribute("aria-expanded", String(open));
      ui.cinemaLyrics.setAttribute("aria-expanded", String(open));
      ui.now.setAttribute("aria-pressed", String(!open));
      syncPanels();
      showControls();
      if (!open) {
        clearTimeout(lyricsTimer);
        lyricsView?.clear();
        if (!ui.queue.hidden && prefs.lyricsPosition === "side") immersiveMotion?.reveal(ui.queue, { x: -9 });
        return;
      }
      const below = ui.cinema.hidden && prefs.lyricsPosition === "below";
      if (dialog.hasAttribute("data-lyrics-spotlight")) {
        immersiveMotion?.reveal(ui.side, { y: 14, opacity: .1, duration: 460 });
        immersiveMotion?.reveal(ui.scene, { x: -18, opacity: .45, duration: 490 });
      } else immersiveMotion?.reveal(ui.lyrics, below ? { y: 8 } : { x: 9 });
      if (ui.cinema.hidden && (stacked.matches || below)) ui.lyrics.scrollIntoView({ block: "nearest" });
      if (lyricsView) {
        paintProgress();
        return;
      }
      const status = ui.lyrics.querySelector('[data-lyrics="status"]');
      status.hidden = false;
      status.textContent = text.loadingLyrics;
      lyricsModule ??= import("./node_modules/aura-lyrics/view.mjs").then(({ createLyricsView }) => {
        if (lifetime.signal.aborted) return;
        const cosmos = spicetify.CosmosAsync;
        lyricsView = createLyricsView(ui.lyrics, lifetime.signal, () => prefs.reduceMotion || windowIdle,
          text, cosmos?.get?.bind(cosmos), onLyricsCue, () => prefs.lyricsBall);
        if (!ui.lyrics.hidden && dialog.open) paintProgress();
      }).catch(() => {
        status.textContent = text.lyricsModuleError;
        lyricsModule = undefined;
      });
    }

    function themeReady() {
      if (getComputedStyle(dialog).getPropertyValue("--aura-theme").trim() === "1") return true;
      spicetify.showNotification(text.themeRequired, true);
      return false;
    }

    function openSettings() {
      session?.close(false);
      const fromDesktop = !dialog.open;
      if (!ui.settings.hidden || (fromDesktop && !themeReady())) return;
      immersiveMotion?.clear();
      syncSettings();
      ui.settingStatus.textContent = "";
      dialog.toggleAttribute("data-settings-only", fromDesktop);
      ui.settings.querySelector("h2").textContent = fromDesktop ? settingsLabel : text.settings;
      ui.settings.hidden = false;
      if (!scenes) personalization().then(({ createScenes }) => {
        if (lifetime.signal.aborted || scenes) return;
        scenes = createScenes({
          ui, text, storage, read: () => prefs,
          keys: [...Object.keys(VISUAL_DEFAULTS).filter(key => key !== "reduceMotion"), "background"],
          apply: change => {
            imageRequest++;
            ui.chooseImage.disabled = false;
            return savePreferences(change);
          },
        });
      }).catch(() => { ui.sceneStatus.textContent = text.saveError; });
      ui.settingsButton.setAttribute("aria-expanded", "true");
      dialog.setAttribute("aria-labelledby", "aura-settings-title");
      ui.shell.inert = true;
      resetParallax();
      if (fromDesktop) dialog.showModal();
      previewTrack();
      player.addEventListener("songchange", previewTrack);
      syncTitleFont(true);
      ui.settings.scrollTop = 0;
      ui.settingsBack.focus();
      immersiveMotion?.reveal(ui.settings.firstElementChild, { y: 7 });
      showControls();
    }

    function closeSettings(restoreFocus) {
      scenes?.reset();
      player.removeEventListener("songchange", previewTrack);
      imageRequest += 1;
      ui.chooseImage.disabled = false;
      ui.settings.hidden = true;
      ui.settingsButton.setAttribute("aria-expanded", "false");
      dialog.removeAttribute("data-settings-only");
      dialog.removeAttribute("aria-labelledby");
      ui.shell.inert = false;
      if (restoreFocus) ui.settingsButton.focus();
      showControls();
    }

    function closeView() {
      session?.close(false);
      if (dialog.open) dialog.close();
      if (dialog.hasAttribute("data-focus")) setFocus(false);
      cinema?.leave();
      ui.cinemaError.hidden = true;
      immersiveMotion?.clear();
      hideCatalog();
      if (!ui.lyrics.hidden) toggleLyrics();
      if (!ui.settings.hidden) closeSettings(false);
      clearTimeout(releaseTimer);
      drag = null;
      observePlayer();
      current = undefined;
      cover = "";
      syncAccent();
      queueSnapshot = undefined;
      ui.queueManual.replaceChildren();
      ui.queueTracks.replaceChildren();
      showImage(ui.cover, "");
      showImage(ui.dockCover, "");
      showImage(ui.background, "");
      updateText(ui.playerError, "");
    }

    function endLaunch() {
      if (dialog.querySelector(".aura-launch-flight")) immersiveMotion?.clear();
    }

    function toggleView(origin) {
      if (dialog.open) {
        closeView();
        return;
      }
      if (!themeReady()) return;
      mini?.close();
      dialog.showModal();
      session?.refresh();
      syncTitleFont(true);
      observePlayer();
      if (!origin || !nativeLayout?.launch(origin, immersiveMotion, ui)) {
        immersiveMotion?.reveal(ui.record, { zoom: .9, opacity: .12, duration: 860 });
      }
      immersiveMotion?.reveal(ui.title.parentElement, { y: 16, opacity: 0, duration: 760, delay: 120 });
      immersiveMotion?.reveal(ui.now.parentElement, { x: -14, opacity: 0, duration: 680, delay: 210 });
      if (!ui.queue.hidden) immersiveMotion?.reveal(ui.queue, { x: 14, opacity: 0, duration: 680, delay: 290 });
    }

    function dismissView() {
      if (session?.visible) session.close();
      else if (dialog.hasAttribute("data-settings-only")) closeView();
      else if (!ui.settings.hidden) closeSettings(true);
      else if (!ui.cinema.hidden) cinema.leave();
      else if (dialog.hasAttribute("data-focus")) setFocus(false);
      else if (catalogMode && catalog) catalog.back();
      else if (catalogMode) hideCatalog();
      else closeView();
    }

    function keyDown(event) {
      if (dialog.open && event.key === "Escape" && !event.isComposing) {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) dismissView();
        return;
      }
      if (event.repeat || event.isComposing || event.getModifierState("AltGraph")) return;
      const editing = event.target instanceof Element &&
        event.target.closest('input:not([type="range"]), textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]');
      const useShift = prefs.modifiers === "ctrl-shift";
      if (editing || event.code !== "Key" + prefs.key || !event.ctrlKey || event.metaKey ||
          event.altKey !== !useShift || event.shiftKey !== useShift) return;
      event.preventDefault();
      event.stopPropagation();
      toggleView();
    }

    async function control(action) {
      updateText(ui.playerError, "");
      try {
        await action();
        syncProgress(true);
      } catch {
        if (dialog.open) updateText(ui.playerError, text.playerError);
      }
    }

    function clearDrag(event) {
      if (event.pointerId !== drag?.pointerId) return;
      clearTimeout(releaseTimer);
      // Deixa o evento change do controle nativo concluir o gesto.
      releaseTimer = setTimeout(() => {
        drag = null;
        if (event.type === "pointercancel") syncProgress();
        showControls();
      }, 0);
    }

    for (const slider of [ui.seek, ui.volume]) {
      slider.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        clearTimeout(releaseTimer);
        const state = readPlayerState();
        drag = { slider, pointerId: event.pointerId, uri: trackFromState(state)?.uri, playbackId: playbackId(state) };
        showControls();
      }, eventOptions);
    }

    ui.seek.addEventListener("input", () => {
      const state = readPlayerState();
      paintProgress(state, playbackDuration(state) * ui.seek.valueAsNumber / 1000);
    }, eventOptions);
    ui.seek.addEventListener("change", () => {
      const state = readPlayerState();
      const track = trackFromState(state);
      if (drag?.slider === ui.seek && (drag.uri !== track?.uri || drag.playbackId !== playbackId(state))) {
        paintProgress();
        return;
      }
      const position = Math.round(playbackDuration(state) * ui.seek.valueAsNumber / 1000);
      if (track && !ui.seek.disabled) control(() => player.seek(position));
    }, eventOptions);
    ui.volume.addEventListener("input", () => {
      session?.manualVolume();
      paintVolume(ui.volume.valueAsNumber / 100);
    }, eventOptions);
    ui.volume.addEventListener("change", () => {
      session?.manualVolume();
      control(() => player.setVolume(ui.volume.valueAsNumber / 100));
    }, eventOptions);
    ui.play.addEventListener("click", () => control(() => player.togglePlay()), eventOptions);
    ui.previous.addEventListener("click", () => control(() => player.back()), eventOptions);
    ui.next.addEventListener("click", () => control(() => player.next()), eventOptions);
    for (const [setting, method] of Object.entries({ like: "toggleHeart", mute: "toggleMute", repeat: "toggleRepeat", shuffle: "toggleShuffle" })) {
      if (!ui[setting].hidden) ui[setting].addEventListener("click", () => control(() => player[method]()), eventOptions);
    }

    function syncFocusButton() {
      const focused = dialog.hasAttribute("data-focus");
      const label = focused ? text.leaveFocus : text.focusMode;
      ui.focusMode.setAttribute("aria-pressed", String(focused));
      ui.focusMode.setAttribute("aria-label", label);
      ui.focusMode.title = label;
      ui.focusMode.querySelector("span").textContent = label;
    }

    function setFocus(enabled) {
      if (enabled) {
        hideCatalog();
        if (!ui.lyrics.hidden) toggleLyrics();
      }
      immersiveMotion?.clear();
      vinyl?.cancel();
      resetParallax();
      dialog.toggleAttribute("data-focus", enabled);
      syncFocusButton();
      syncPanels();
      if (!dialog.open) return;
      ui.focusMode.focus({ preventScroll: true });
      immersiveMotion?.reveal(ui.hero, { y: 8, zoom: .98, duration: 340 });
      showControls();
    }

    ui.focusMode.addEventListener("click", () => setFocus(!dialog.hasAttribute("data-focus")), eventOptions);
    ui.miniButton.addEventListener("click", async () => {
      try {
        const { createMiniPlayer } = await personalization();
        if (!immersiveActive() || lifetime.signal.aborted) return;
        mini ??= createMiniPlayer({
          text, player, signal: lifetime.signal, open: () => toggleView(),
          read: () => {
            const state = readPlayerState();
            const track = trackFromState(state);
            const paused = state?.isPaused ?? state?.is_paused;
            const info = trackDetails(track, text);
            return { title: info.title, artist: info.artist, artwork: thumbnailArtwork(track) || info.artwork,
              playing: !!track && (typeof paused === "boolean" ? !paused : readPlayer("isPlaying")) };
          },
        });
        closeView();
        mini.show();
      } catch { spicetify.showNotification?.(text.playerError, true); }
    }, eventOptions);
    ui.settingsButton.addEventListener("click", openSettings, eventOptions);
    ui.lyricsButton.addEventListener("click", toggleLyrics, eventOptions);
    ui.cinemaLyrics.addEventListener("click", toggleLyrics, eventOptions);
    ui.settingsBack.addEventListener("click", dismissView, eventOptions);
    ui.exit.addEventListener("click", closeView, eventOptions);
    ui.now.addEventListener("click", () => {
      hideCatalog();
      if (!ui.lyrics.hidden) toggleLyrics();
      ui.title.focus();
    }, eventOptions);
    ui.catalogBack.addEventListener("click", () => catalog ? catalog.back() : hideCatalog(), eventOptions);
    ui.library.addEventListener("click", () => showCatalog("library"), eventOptions);
    ui.favorites.addEventListener("click", () => showCatalog("favorites"), eventOptions);
    ui.searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const query = ui.query.value.trim();
      ui.query.value = "";
      closeView();
      try {
        spicetify.Platform.History.push(query ? "/search/" + encodeURIComponent(query) : "/search");
      } catch {
        spicetify.showNotification(text.navigationError, true);
      }
    }, eventOptions);

    for (const setting of ["modifiers", "key", "colorMode", "lyricsPosition", "accent", "titleFont"]) {
      ui[setting].addEventListener("change", () => savePreferences({ [setting]: ui[setting].value }), eventOptions);
    }
    for (const setting of TOGGLES) {
      ui[setting].addEventListener("change", () => savePreferences({ [setting]: ui[setting].checked }), eventOptions);
    }
    for (const setting of Object.keys(VISUAL_RANGES)) {
      const slider = ui[setting];
      slider.addEventListener("input", () => {
        paintRange(slider, slider.valueAsNumber, slider.value + "%");
        applyVisualRanges({ ...prefs, [setting]: slider.valueAsNumber });
      }, eventOptions);
      slider.addEventListener("change", () => savePreferences({ [setting]: slider.valueAsNumber }), eventOptions);
    }
    ui.resetVisual.addEventListener("click", () => savePreferences(VISUAL_DEFAULTS), eventOptions);
    const boundLyricsOffset = (offset, limit = MAX_LYRICS_OFFSET) => Math.round(Math.max(-limit, Math.min(limit, offset)));
    ui.lyricsOffset.addEventListener("change", () => {
      const offset = ui.lyricsOffset.valueAsNumber;
      savePreferences({ lyricsOffsetMs: Number.isFinite(offset) ? boundLyricsOffset(offset) : 0 });
    }, eventOptions);
    ui.resetLyricsOffset.addEventListener("click", () => savePreferences({ lyricsOffsetMs: 0 }), eventOptions);
    function setTrackTiming(offset) {
      if (!TRACK_URI.test(lyricsTrack?.uri ?? "")) return;
      const key = timingKey();
      const offsets = { ...prefs.lyricsTrackOffsets };
      delete offsets[key];
      if (Number.isFinite(offset)) offsets[key] = boundLyricsOffset(offset, lyricsTrack.video ? MAX_VIDEO_OFFSET : MAX_LYRICS_OFFSET);
      savePreferences({ lyricsTrackOffsets: offsets });
    }
    ui.lyricsEarlier.addEventListener("click", () => setTrackTiming(lyricsOffset() - 100), eventOptions);
    ui.lyricsLater.addEventListener("click", () => setTrackTiming(lyricsOffset() + 100), eventOptions);
    ui.resetTrackTiming.addEventListener("click", () => setTrackTiming(), eventOptions);
    ui.syncVerse.addEventListener("click", () => {
      const state = readPlayerState();
      const first = lyricsView?.firstVerseMs();
      if (!lyricsTrack?.video || ui.cinema.hidden || !ui.videoStatus.hidden ||
          trackFromState(state)?.uri !== lyricsTrack.uri || !Number.isFinite(first)) return;
      setTrackTiming(lyricsPosition(playbackPosition(state)) - first);
    }, eventOptions);
    ui.chooseImage.addEventListener("click", () => ui.file.click(), eventOptions);
    ui.useCover.addEventListener("click", () => {
      imageRequest += 1;
      ui.chooseImage.disabled = false;
      savePreferences({ background: null });
    }, eventOptions);
    ui.file.addEventListener("change", async () => {
      const file = ui.file.files[0];
      ui.file.value = "";
      if (!file) return;
      const request = ++imageRequest;
      ui.chooseImage.disabled = true;
      ui.settingStatus.textContent = text.preparingImage;
      try {
        const background = await encodeBackground(file, text);
        if (request !== imageRequest) return;
        if (!validatePreferences({ ...prefs, background }).background) {
          throw new Error(text.imageStillTooLarge);
        }
        savePreferences({ background });
      } catch (error) {
        if (request === imageRequest) updateText(ui.settingStatus, error.message);
      } finally {
        if (request === imageRequest) ui.chooseImage.disabled = false;
      }
    }, eventOptions);

    for (const image of [ui.cover, ui.dockCover, ui.background]) {
      image.addEventListener("load", () => { image.hidden = image.currentSrc !== image.src; }, eventOptions);
    }
    ui.cover.addEventListener("error", () => { ui.cover.hidden = true; }, eventOptions);
    ui.dockCover.addEventListener("error", () => { ui.dockCover.hidden = true; }, eventOptions);
    ui.background.addEventListener("error", () => {
      if (prefs.background && ui.background.getAttribute("src") === prefs.background) {
        prefs = { ...prefs, background: null };
        savePreferences({});
      } else ui.background.hidden = true;
    }, eventOptions);

    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      dismissView();
    }, eventOptions);
    dialog.addEventListener("close", () => {
      if (!dialog.open) closeView();
    }, eventOptions);
    dialog.addEventListener("click", (event) => {
      const button = event.target instanceof Element && event.target.closest("button");
      if (!button || button.disabled || !ui.settings.hidden || session?.visible || button === ui.exit) return;
      immersiveMotion?.wave(event.detail ? { x: event.clientX, y: event.clientY } : button, 92);
    }, { ...eventOptions, capture: true });
    for (const event of ["pointermove", "pointerdown", "keydown", "focusin"]) {
      dialog.addEventListener(event, showControls, eventOptions);
    }
    dialog.addEventListener("pointermove", moveParallax, { ...eventOptions, passive: true });
    dialog.addEventListener("pointerleave", resetParallax, eventOptions);
    reducedMotion.addEventListener("change", () => {
      endLaunch();
      resetParallax();
      vinyl?.cancel();
      syncAmbient();
      catalog?.refreshEffects?.();
    }, eventOptions);
    stacked.addEventListener("change", resetParallax, eventOptions);
    window.addEventListener("resize", endLaunch, eventOptions);
    window.addEventListener("pointerup", clearDrag, { ...eventOptions, capture: true });
    window.addEventListener("pointercancel", clearDrag, { ...eventOptions, capture: true });
    window.addEventListener("keydown", keyDown, { ...eventOptions, capture: true });
    document.addEventListener("visibilitychange", observePlayer, eventOptions);

    try {
      if (spicetify.Topbar?.Button) {
        settingsButton = new spicetify.Topbar.Button(settingsLabel, settingsIcon, openSettings);
        settingsButton.element?.querySelector("button")?.setAttribute("aria-haspopup", "dialog");
      }
    } catch { /* The profile menu can also open settings. */ }
    try {
      if (spicetify.Menu?.Item) {
        settingsItem = new spicetify.Menu.Item(settingsLabel, false, openSettings, settingsIcon);
        settingsItem.register();
      }
    } catch { /* The top bar works independently of the profile menu. */ }

    try {
      if (spicetify.Menu?.Item) {
        const item = new spicetify.Menu.Item(immersiveLabel, false, () => toggleView(), "album");
        item.register();
        profileItem = item;
      }
    } catch { /* O atalho de teclado também abre o modo imersivo. */ }
    syncSettings();
    palette.then(({ createAmbient }) => {
      if (lifetime.signal.aborted) return;
      ambient = createAmbient({ dialog, ui, signal: lifetime.signal });
      syncAmbient();
    });
    import("./node_modules/aura-native/vinyl.mjs").then(({ createVinylExchange }) => {
      if (!lifetime.signal.aborted) vinyl = createVinylExchange({ dialog, ui, signal: lifetime.signal });
    });
    import("./node_modules/aura-native/cinema.mjs").then(({ createCinema }) => {
      if (lifetime.signal.aborted) return;
      cinema = createCinema({
        dialog, ui,
        getPlayer: () => typeof spicetify.Platform.PlayerAPI?.sendSignal === "function"
          ? spicetify.Platform.PlayerAPI : player.origin,
        getConnect: () => spicetify.Platform.ConnectDevicesAPI ?? spicetify.Platform.ConnectAPI,
        readState: readPlayerState, setView: setCinemaView, signal: lifetime.signal,
      });
      if (immersiveActive()) cinema.sync(readPlayerState());
    }).catch((error) => console.warn("[AURA] Cinema unavailable.", error));
    import("./node_modules/aura-native/motion.mjs").then(({ createMotion }) => {
      if (lifetime.signal.aborted) return;
      immersiveMotion = createMotion({
        host: dialog,
        signal: lifetime.signal,
        enabled: () => dialog.open && !windowIdle && !prefs.reduceMotion,
      });
    }).catch((error) => console.warn("[AURA] Animações do modo imersivo indisponíveis.", error));
    import("./node_modules/aura-native/session.mjs").then(({ createSession }) => {
      if (lifetime.signal.aborted) return;
      session = createSession({
        dialog, ui, text, player, storage, signal: lifetime.signal,
        readState: readPlayerState,
        device: () => {
          const connect = spicetify.Platform.ConnectDevicesAPI ?? spicetify.Platform.ConnectAPI;
          return connect?.getActiveDevice?.() ?? connect?.getConnectState?.()?.activeDevice;
        },
        describe: track => {
          const { title, primaryArtist, artwork } = trackDetails(track, text);
          return { title, artist: primaryArtist, artwork: thumbnailArtwork(track) || artwork };
        },
        entrance: node => {
          immersiveMotion?.clear();
          resetParallax();
          immersiveMotion?.reveal(node, { y: 10, duration: 300 });
        },
        alert: message => spicetify.showNotification?.(message, true),
      });
    }).catch(error => console.warn("[AURA] Session unavailable.", error));
    import("./node_modules/aura-native/view.mjs").then(({ createNativeLayout }) => {
      if (lifetime.signal.aborted) return;
      nativeLayout = createNativeLayout({
        spicetify,
        navClock, syncClock,
        immersiveLabel, openImmersive: toggleView,
        onIdle: (enabled) => {
          windowIdle = enabled;
          if (!ui.lyrics.hidden) lyricsView?.resetLayout();
          if (enabled) {
            immersiveMotion?.clear();
            vinyl?.cancel();
            resetParallax();
          }
          observePlayer();
        },
        signal: lifetime.signal,
        layoutLabel: "AURA After Hours · " + text.floatingPanels,
        preferences: () => prefs,
        setLayout: (enabled) => savePreferences({ nativeLayout: enabled }),
        accentForArtwork,
        getTrack: () => {
          const state = readPlayerState();
          const track = trackFromState(state);
          if (!track) return null;
          const paused = state?.isPaused ?? state?.is_paused;
          const playing = !(state?.isBuffering ?? state?.is_buffering) &&
            (typeof paused === "boolean" ? !paused : readPlayer("isPlaying"));
          return { uri: track.uri, playing, artwork: thumbnailArtwork(track) || trackDetails(track, text).artwork };
        },
      });
    }).catch((error) => console.warn("[AURA] Layout da janela normal indisponível.", error));

    window.addEventListener("pagehide", () => {
      closeView();
      lifetime.abort();
      clearTimeout(clockTimer);
      document.documentElement.style.removeProperty("--aura-glass-amount");
      document.documentElement.removeAttribute("data-aura-clear-glass");
      profileItem?.deregister();
      settingsButton?.deregister?.();
      settingsItem?.deregister?.();
      dialog.remove();
    }, { once: true });
  }

  function init(attempt = 0) {
    const spicetify = globalThis.Spicetify;
    if (document.getElementById(THEME_ID)) return;
    let ready = document.body && spicetify?.Player?.addEventListener &&
      spicetify.Platform && spicetify.LocalStorage;
    if (ready && !spicetify.Player.data?.item && !spicetify.Player.data?.track) {
      try { spicetify.Player.getProgress(); }
      catch { ready = false; }
    }
    if (!ready) {
      if (attempt < 80) setTimeout(() => init(attempt + 1), 250);
      else console.warn("[AURA] As APIs necessárias do Spicetify não carregaram.");
      return;
    }
    mount(spicetify);
  }

  init();
})();
