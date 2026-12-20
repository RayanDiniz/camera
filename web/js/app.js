// Câmera da ZinidTech: fotos com filtros, scanner de documentos em PDF e leitor de QR code.
// Tudo acontece no aparelho: nenhuma imagem sai dele, a não ser que você salve ou copie.
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const PREF = "zt-camera";
  const { FILTROS, porId } = window.CameraFiltros;
  const Qr = window.CameraQr;
  const Doc = window.CameraDocumento;
  const Pdf = window.CameraPdf;

  // Ícones deste app (traço 2 px, 24 x 24), além dos comuns do ZT.
  const DESENHOS = {
    lanterna: '<path d="M9 2h6l-1 6h-4zM10 8h4v3l-1 11h-2L10 11z"/><path d="M12 13v2"/>',
    grade: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
    temporizador: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
    trocar: '<path d="M4 10a8 8 0 0 1 14-4.5L20 8"/><path d="M20 3v5h-5"/><path d="M20 14a8 8 0 0 1-14 4.5L4 16"/><path d="M4 21v-5h5"/>',
    imagem: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    escudo: '<path d="M12 3 5 6v6c0 4 3 7.5 7 9 4-1.5 7-5 7-9V6z"/>',
    girar: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/>',
  };
  const icone = (n) => (DESENHOS[n] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${DESENHOS[n]}</svg>` : ZT.icone(n));

  $("lanterna").innerHTML = icone("lanterna");
  $("grade").innerHTML = icone("grade");
  $("temporizador").insertAdjacentHTML("afterbegin", icone("temporizador"));
  $("abrir-menu").innerHTML = ZT.icone("opcoes");
  $("abrir-imagem").innerHTML = icone("imagem") + "Abrir imagem do aparelho";
  $("privacidade").innerHTML = icone("escudo") + "Política de privacidade";
  $("trocar").innerHTML = icone("trocar");
  $("fechar-foto").innerHTML = ZT.icone("fechar");
  $("fechar-ajuste").innerHTML = ZT.icone("fechar");
  $("fechar-paginas").innerHTML = ZT.icone("voltar");
  $("girar").innerHTML = icone("girar");

  // ---------- Preferências ----------
  const pref = Object.assign({ modo: "foto", filtro: "original", grade: false, temporizador: 0, frente: false }, ZT.carregar(PREF, {}) || {});
  if (!["foto", "documento", "qr"].includes(pref.modo)) pref.modo = "foto";
  if (![0, 3, 10].includes(pref.temporizador)) pref.temporizador = 0;
  pref.filtro = porId(pref.filtro).id;
  const guardarPref = () => ZT.salvar(PREF, { modo: pref.modo, filtro: pref.filtro, grade: !!pref.grade, temporizador: pref.temporizador, frente: !!pref.frente });

  // ---------- Câmera ----------
  const video = $("video");
  let fluxo = null;
  let lanternaLigada = false;
  let iniciando = null;

  function pararCamera() {
    if (fluxo) fluxo.getTracks().forEach((t) => t.stop());
    fluxo = null;
    video.srcObject = null;
  }

  async function iniciarCamera() {
    if (iniciando) return iniciando;
    iniciando = (async () => {
      pararCamera();
      $("sem-camera").hidden = true;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        mostrarSemCamera("Câmera indisponível", "Este navegador não dá acesso à câmera. Você ainda pode abrir uma imagem do aparelho.");
        return;
      }
      const pedido = (frente) => ({
        audio: false,
        video: { facingMode: { ideal: frente ? "user" : "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      try {
        try {
          fluxo = await navigator.mediaDevices.getUserMedia(pedido(pref.frente));
        } catch (e) {
          if (e && (e.name === "NotAllowedError" || e.name === "SecurityError")) throw e;
          fluxo = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
        }
        video.srcObject = fluxo;
        await video.play().catch(() => {});
        const trilha = fluxo.getVideoTracks()[0];
        const ajustes = trilha && trilha.getSettings ? trilha.getSettings() : {};
        const frente = ajustes.facingMode ? ajustes.facingMode === "user" : pref.frente;
        video.classList.toggle("espelhado", !!frente);
        const capacidades = trilha && trilha.getCapabilities ? trilha.getCapabilities() : {};
        $("lanterna").hidden = !capacidades.torch;
        lanternaLigada = false;
        $("lanterna").setAttribute("aria-pressed", "false");
        const cameras = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
        $("trocar").hidden = cameras.length < 2;
        if (pref.modo === "qr") iniciarLeitura();
      } catch (e) {
        pararCamera();
        if (e && (e.name === "NotAllowedError" || e.name === "SecurityError")) {
          mostrarSemCamera("Sem acesso à câmera", "Permita o acesso à câmera nas configurações para tirar fotos, escanear documentos e ler QR codes.");
        } else {
          mostrarSemCamera("Nenhuma câmera encontrada", "Conecte uma câmera ou abra uma imagem do aparelho.");
        }
      }
    })();
    try { await iniciando; } finally { iniciando = null; }
  }

  function mostrarSemCamera(titulo, texto) {
    $("sem-camera-titulo").textContent = titulo;
    $("sem-camera-texto").textContent = texto;
    $("sem-camera").hidden = false;
    $("lanterna").hidden = true;
    $("trocar").hidden = true;
  }

  const cameraPronta = () => fluxo && video.videoWidth > 0;

  $("tentar-camera").addEventListener("click", iniciarCamera);
  $("sem-camera-imagem").addEventListener("click", () => $("arquivo").click());
  $("trocar").addEventListener("click", () => { pref.frente = !pref.frente; guardarPref(); iniciarCamera(); });
  $("lanterna").addEventListener("click", async () => {
    const trilha = fluxo && fluxo.getVideoTracks()[0];
    if (!trilha) return;
    try {
      await trilha.applyConstraints({ advanced: [{ torch: !lanternaLigada }] });
      lanternaLigada = !lanternaLigada;
      $("lanterna").setAttribute("aria-pressed", String(lanternaLigada));
    } catch (e) {
      ZT.aviso("A lanterna não respondeu.");
    }
  });

  // A câmera desliga quando o app sai da tela e volta quando ele reaparece.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { pararLeitura(); pararCamera(); }
    else if (painelAberto() === null) iniciarCamera();
  });

  // ---------- Grade e temporizador ----------
  function desenharGrade() {
    $("linhas-grade").hidden = !pref.grade || pref.modo === "qr";
    $("grade").setAttribute("aria-pressed", String(!!pref.grade));
  }
  function desenharTemporizador() {
    $("temporizador-valor").textContent = pref.temporizador ? String(pref.temporizador) : "";
    $("temporizador").setAttribute("aria-label", pref.temporizador ? `Temporizador de ${pref.temporizador} segundos` : "Temporizador desligado");
    $("temporizador").setAttribute("aria-pressed", String(!!pref.temporizador));
  }
  $("grade").addEventListener("click", () => { pref.grade = !pref.grade; guardarPref(); desenharGrade(); });
  $("temporizador").addEventListener("click", () => {
    pref.temporizador = pref.temporizador === 0 ? 3 : pref.temporizador === 3 ? 10 : 0;
    guardarPref();
    desenharTemporizador();
    ZT.aviso(pref.temporizador ? `Temporizador de ${pref.temporizador} segundos.` : "Temporizador desligado.");
  });

  // ---------- Filtros ----------
  function chips(caixa, itens, atual, aoEscolher) {
    caixa.replaceChildren(...itens.map((f) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.setAttribute("role", "radio");
      b.dataset.id = f.id;
      b.textContent = f.nome;
      b.setAttribute("aria-checked", String(f.id === atual));
      b.addEventListener("click", () => {
        caixa.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-checked", String(c === b)));
        aoEscolher(f.id);
      });
      return b;
    }));
  }
  function aplicarFiltroAoVivo() { video.style.filter = pref.modo === "foto" ? porId(pref.filtro).css : "none"; }
  chips($("faixa-filtros"), FILTROS, pref.filtro, (id) => { pref.filtro = id; guardarPref(); aplicarFiltroAoVivo(); });

  // ---------- Modos ----------
  const DICAS = { foto: "", documento: "Enquadre a folha inteira, de preferência sobre uma mesa escura.", qr: "Aponte para um QR code." };
  function trocarModo(modo) {
    pref.modo = modo;
    guardarPref();
    document.querySelectorAll("#modos [data-modo]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.modo === modo)));
    $("faixa-filtros").hidden = modo !== "foto";
    $("moldura-qr").hidden = modo !== "qr";
    $("moldura-doc").hidden = modo !== "documento";
    $("obturador").hidden = modo === "qr";
    $("obturador").classList.toggle("documento", modo === "documento");
    $("obturador").setAttribute("aria-label", modo === "documento" ? "Escanear página" : "Tirar foto");
    $("dica").textContent = DICAS[modo];
    desenharGrade();
    aplicarFiltroAoVivo();
    desenharPaginas();
    if (modo === "qr") iniciarLeitura(); else pararLeitura();
  }
  $("modos").addEventListener("click", (e) => {
    const b = e.target.closest("[data-modo]");
    if (b && b.dataset.modo !== pref.modo) trocarModo(b.dataset.modo);
  });

  // ---------- Captura ----------
  const MAX_LADO = 4096;
  function quadroAtual(filtroCss) {
    const w = video.videoWidth, h = video.videoHeight;
    const f = Math.min(1, MAX_LADO / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.round(w * f);
    c.height = Math.round(h * f);
    const ctx = c.getContext("2d");
    if (filtroCss && filtroCss !== "none") ctx.filter = filtroCss;
    if (video.classList.contains("espelhado")) { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, 0, 0, c.width, c.height);
    return c;
  }

  function clarao() {
    const el = $("clarao");
    el.classList.add("ativo");
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove("ativo")));
  }

  let contando = false;
  async function contagem() {
    if (!pref.temporizador) return true;
    contando = true;
    $("obturador").disabled = true;
    const el = $("contagem");
    el.hidden = false;
    for (let s = pref.temporizador; s > 0; s--) {
      el.textContent = String(s);
      await new Promise((r) => setTimeout(r, 1000));
      if (!contando) break;
    }
    el.hidden = true;
    $("obturador").disabled = false;
    const ok = contando;
    contando = false;
    return ok;
  }

  $("obturador").addEventListener("click", async () => {
    if (contando) { contando = false; return; }
    if (!cameraPronta()) { ZT.aviso("A câmera ainda não está pronta."); return; }
    if (!(await contagem())) return;
    clarao();
    if (pref.modo === "foto") abrirFoto(quadroAtual("none"));
    else if (pref.modo === "documento") abrirAjuste(quadroAtual("none"));
  });

  // ---------- Painéis ----------
  const PAINEIS = ["painel-foto", "painel-ajuste", "painel-paginas"];
  const painelAberto = () => PAINEIS.find((id) => !$(id).hidden) || null;
  function abrirPainel(id) {
    PAINEIS.forEach((p) => { $(p).hidden = p !== id; });
    $("tela").setAttribute("aria-hidden", "true");
    pararLeitura();
    pararCamera();
  }
  function fecharPainel() {
    PAINEIS.forEach((p) => { $(p).hidden = true; });
    $("tela").removeAttribute("aria-hidden");
    iniciarCamera();
  }

  // ---------- Foto: filtro e salvar ----------
  let fotoOriginal = null;
  let filtroFoto = "original";
  function abrirFoto(canvas) {
    fotoOriginal = canvas;
    filtroFoto = pref.filtro;
    chips($("foto-filtros"), FILTROS, filtroFoto, (id) => { filtroFoto = id; desenharFoto(); });
    abrirPainel("painel-foto");
    desenharFoto();
  }
  function fotoFiltrada() {
    const c = document.createElement("canvas");
    c.width = fotoOriginal.width;
    c.height = fotoOriginal.height;
    const ctx = c.getContext("2d");
    const css = porId(filtroFoto).css;
    if (css !== "none") ctx.filter = css;
    ctx.drawImage(fotoOriginal, 0, 0);
    return c;
  }
  function desenharFoto() {
    const alvo = $("foto-canvas");
    const f = Math.min(1, 1600 / Math.max(fotoOriginal.width, fotoOriginal.height));
    alvo.width = Math.round(fotoOriginal.width * f);
    alvo.height = Math.round(fotoOriginal.height * f);
    const ctx = alvo.getContext("2d");
    ctx.filter = porId(filtroFoto).css;
    ctx.drawImage(fotoOriginal, 0, 0, alvo.width, alvo.height);
    ctx.filter = "none";
  }
  const descartarFoto = () => { fotoOriginal = null; fecharPainel(); };
  $("fechar-foto").addEventListener("click", descartarFoto);
  $("descartar-foto").addEventListener("click", descartarFoto);
  $("salvar-foto").addEventListener("click", async () => {
    const botao = $("salvar-foto");
    botao.disabled = true;
    try {
      const blob = await paraBlob(fotoFiltrada(), "image/jpeg", 0.92);
      const ok = await salvarArquivo(blob, `Foto-${carimbo()}.jpg`, "image/jpeg");
      if (ok) { pref.filtro = filtroFoto; guardarPref(); chips($("faixa-filtros"), FILTROS, pref.filtro, (id) => { pref.filtro = id; guardarPref(); aplicarFiltroAoVivo(); }); fotoOriginal = null; fecharPainel(); }
    } finally {
      botao.disabled = false;
    }
  });

  // ---------- Documento: bordas, realce e páginas ----------
  const REALCES = [
    { id: "documento", nome: "Documento" },
    { id: "cinza", nome: "Cinza" },
    { id: "cor", nome: "Cor" },
    { id: "original", nome: "Original" },
  ];
  let ajuste = null; // { imagem (ImageData), cantos, etapa: "bordas" | "realce", endireitada, realce, final }
  const paginas = []; // { jpeg: Uint8Array, miniatura: string }

  function lerPixels(canvas) {
    return canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
  }
  function paraCanvas(img) {
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    c.getContext("2d").putImageData(new ImageData(img.data, img.width, img.height), 0, 0);
    return c;
  }

  function abrirAjuste(canvas) {
    // Para achar as bordas e endireitar, uma versão de até 2000 px basta e deixa tudo rápido no celular.
    const f = Math.min(1, 2000 / Math.max(canvas.width, canvas.height));
    let base = canvas;
    if (f < 1) {
      base = document.createElement("canvas");
      base.width = Math.round(canvas.width * f);
      base.height = Math.round(canvas.height * f);
      base.getContext("2d").drawImage(canvas, 0, 0, base.width, base.height);
    }
    const imagem = lerPixels(base);
    const achado = Doc.acharFolha(imagem);
    ajuste = { base, imagem, cantos: achado.cantos, etapa: "bordas", realce: "documento" };
    abrirPainel("painel-ajuste");
    mostrarEtapaBordas(achado.achou);
  }

  function mostrarEtapaBordas(achou) {
    ajuste.etapa = "bordas";
    $("titulo-ajuste").textContent = "Ajustar bordas";
    $("realces").hidden = true;
    $("girar").hidden = true;
    $("quadro").classList.remove("sem-cantos");
    $("voltar-ajuste").textContent = "Refazer";
    $("confirmar-ajuste").textContent = "Continuar";
    desenharNoQuadro(ajuste.base);
    if (achou === false) ZT.aviso("Não achei as bordas da folha. Arraste os cantos até elas.");
  }

  function desenharNoQuadro(fonte) {
    const palco = $("palco-ajuste");
    const canvas = $("ajuste-canvas");
    const maxW = palco.clientWidth - 32, maxH = palco.clientHeight - 16;
    const f = Math.min(maxW / fonte.width, maxH / fonte.height, 1);
    canvas.width = Math.max(1, Math.round(fonte.width * f));
    canvas.height = Math.max(1, Math.round(fonte.height * f));
    canvas.style.width = canvas.width + "px";
    canvas.style.height = canvas.height + "px";
    canvas.getContext("2d").drawImage(fonte, 0, 0, canvas.width, canvas.height);
    ajuste.escala = f;
    posicionarCantos();
  }

  function posicionarCantos() {
    if (!ajuste || ajuste.etapa !== "bordas") return;
    const f = ajuste.escala;
    const pontos = ajuste.cantos.map((p) => ({ x: p.x * f, y: p.y * f }));
    document.querySelectorAll(".canto").forEach((el) => {
      const p = pontos[Number(el.dataset.canto)];
      el.style.left = p.x + "px";
      el.style.top = p.y + "px";
    });
    $("contorno-poligono").setAttribute("points", pontos.map((p) => `${p.x},${p.y}`).join(" "));
  }

  // Arrastar os cantos (dedo, mouse ou caneta). Setas do teclado também movem o canto em foco.
  let arrastando = null;
  document.querySelectorAll(".canto").forEach((el) => {
    el.addEventListener("pointerdown", (e) => {
      arrastando = Number(el.dataset.canto);
      el.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    el.addEventListener("pointermove", (e) => {
      if (arrastando === null || !ajuste) return;
      const r = $("ajuste-canvas").getBoundingClientRect();
      const f = ajuste.escala;
      ajuste.cantos[arrastando] = {
        x: Math.min(Math.max((e.clientX - r.left) / f, 0), ajuste.imagem.width - 1),
        y: Math.min(Math.max((e.clientY - r.top) / f, 0), ajuste.imagem.height - 1),
      };
      posicionarCantos();
    });
    const soltar = () => { arrastando = null; };
    el.addEventListener("pointerup", soltar);
    el.addEventListener("pointercancel", soltar);
    el.addEventListener("keydown", (e) => {
      const passo = (e.shiftKey ? 20 : 4) / ajuste.escala;
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) return;
      e.preventDefault();
      const i = Number(el.dataset.canto);
      const p = ajuste.cantos[i];
      ajuste.cantos[i] = {
        x: Math.min(Math.max(p.x + d[0] * passo, 0), ajuste.imagem.width - 1),
        y: Math.min(Math.max(p.y + d[1] * passo, 0), ajuste.imagem.height - 1),
      };
      posicionarCantos();
    });
  });
  window.addEventListener("resize", () => {
    if (!ajuste || $("painel-ajuste").hidden) return;
    desenharNoQuadro(ajuste.etapa === "bordas" ? ajuste.base : ajuste.final);
  });

  function mostrarEtapaRealce() {
    let endireitada;
    try {
      const t = Doc.tamanhoSaida(ajuste.cantos, 2000);
      endireitada = Doc.endireitar(ajuste.imagem, ajuste.cantos, t.largura, t.altura);
    } catch (e) {
      ZT.aviso("Os cantos estão muito juntos. Afaste-os até as bordas da folha.");
      return;
    }
    ajuste.endireitada = endireitada;
    ajuste.etapa = "realce";
    $("titulo-ajuste").textContent = "Realçar página";
    $("quadro").classList.add("sem-cantos");
    $("realces").hidden = false;
    $("girar").hidden = false;
    $("voltar-ajuste").textContent = "Bordas";
    $("confirmar-ajuste").textContent = "Adicionar";
    chips($("realces"), REALCES, ajuste.realce, (id) => { ajuste.realce = id; aplicarRealce(); });
    aplicarRealce();
  }
  function aplicarRealce() {
    ajuste.final = paraCanvas(Doc.realcar(ajuste.endireitada, ajuste.realce));
    desenharNoQuadro(ajuste.final);
  }

  $("girar").addEventListener("click", () => {
    if (!ajuste || ajuste.etapa !== "realce") return;
    ajuste.endireitada = Doc.girar(ajuste.endireitada);
    aplicarRealce();
  });
  $("fechar-ajuste").addEventListener("click", () => { ajuste = null; fecharPainel(); });
  $("voltar-ajuste").addEventListener("click", () => {
    if (ajuste && ajuste.etapa === "realce") mostrarEtapaBordas();
    else { ajuste = null; fecharPainel(); }
  });
  $("confirmar-ajuste").addEventListener("click", async () => {
    if (!ajuste) return;
    if (ajuste.etapa === "bordas") { mostrarEtapaRealce(); return; }
    const blob = await paraBlob(ajuste.final, "image/jpeg", 0.88);
    const jpeg = new Uint8Array(await blob.arrayBuffer());
    const mini = document.createElement("canvas");
    const f = 240 / Math.max(ajuste.final.width, ajuste.final.height);
    mini.width = Math.round(ajuste.final.width * f);
    mini.height = Math.round(ajuste.final.height * f);
    mini.getContext("2d").drawImage(ajuste.final, 0, 0, mini.width, mini.height);
    paginas.push({ jpeg, miniatura: mini.toDataURL("image/jpeg", 0.8) });
    ajuste = null;
    fecharPainel();
    desenharPaginas();
    ZT.aviso(`Página ${paginas.length} pronta.`, "Ver", abrirPaginas);
  });

  function desenharPaginas() {
    const temPaginas = paginas.length > 0 && pref.modo === "documento";
    $("paginas").hidden = !temPaginas;
    $("lateral-vazio").hidden = temPaginas;
    $("paginas-numero").textContent = String(paginas.length);
    if (paginas.length) $("paginas").style.backgroundImage = `url("${paginas[paginas.length - 1].miniatura}")`;
    if (pref.modo === "documento") {
      $("dica").textContent = paginas.length ? `${paginas.length} ${paginas.length === 1 ? "página" : "páginas"}. Toque no quadrado para salvar o PDF.` : DICAS.documento;
    }
  }

  function abrirPaginas() {
    if (!paginas.length) return;
    $("titulo-paginas").textContent = `${paginas.length} ${paginas.length === 1 ? "página" : "páginas"}`;
    $("lista-paginas").replaceChildren(...paginas.map((p, i) => {
      const li = document.createElement("li");
      const img = document.createElement("img");
      img.src = p.miniatura;
      img.alt = `Página ${i + 1}`;
      const rodape = document.createElement("div");
      rodape.className = "rodape-pagina";
      const rotulo = document.createElement("span");
      rotulo.textContent = `Página ${i + 1}`;
      const apagar = document.createElement("button");
      apagar.type = "button";
      apagar.className = "zt-icone-botao";
      apagar.setAttribute("aria-label", `Tirar a página ${i + 1}`);
      apagar.innerHTML = ZT.icone("lixeira");
      apagar.addEventListener("click", () => {
        const [removida] = paginas.splice(i, 1);
        desenharPaginas();
        if (paginas.length) abrirPaginas(); else fecharPainel();
        ZT.aviso(`Página ${i + 1} tirada.`, "Desfazer", () => {
          paginas.splice(i, 0, removida);
          desenharPaginas();
          if (!$("painel-paginas").hidden) abrirPaginas();
        });
      });
      rodape.append(rotulo, apagar);
      li.append(img, rodape);
      return li;
    }));
    abrirPainel("painel-paginas");
  }
  $("paginas").addEventListener("click", abrirPaginas);
  $("fechar-paginas").addEventListener("click", fecharPainel);
  $("mais-paginas").addEventListener("click", fecharPainel);
  $("salvar-pdf").addEventListener("click", async () => {
    if (!paginas.length) return;
    const botao = $("salvar-pdf");
    botao.disabled = true;
    try {
      const nome = `Documento-${carimbo()}`;
      const bytes = Pdf.criar(paginas.map((p) => p.jpeg), nome);
      const ok = await salvarArquivo(new Blob([bytes], { type: "application/pdf" }), nome + ".pdf", "application/pdf");
      if (ok) { paginas.length = 0; desenharPaginas(); fecharPainel(); }
    } catch (e) {
      ZT.aviso("Não consegui montar o PDF.");
    } finally {
      botao.disabled = false;
    }
  });

  // ---------- QR code ----------
  const detector = "BarcodeDetector" in window ? (() => { try { return new window.BarcodeDetector({ formats: ["qr_code"] }); } catch (e) { return null; } })() : null;
  const amostra = document.createElement("canvas");
  let leitura = null;
  let ocupado = false;

  async function lerQuadro(fonte, largura, altura, insistir) {
    if (detector) {
      try {
        const achados = await detector.detect(fonte);
        if (achados.length) return achados[0].rawValue;
        if (!insistir) return null;
      } catch (e) { /* cai para o jsQR */ }
    }
    const f = Math.min(1, (insistir ? 1600 : 720) / Math.max(largura, altura));
    amostra.width = Math.max(1, Math.round(largura * f));
    amostra.height = Math.max(1, Math.round(altura * f));
    const ctx = amostra.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(fonte, 0, 0, amostra.width, amostra.height);
    const d = ctx.getImageData(0, 0, amostra.width, amostra.height);
    const r = window.jsQR(d.data, d.width, d.height, { inversionAttempts: insistir ? "attemptBoth" : "dontInvert" });
    return r ? r.data : null;
  }

  function iniciarLeitura() {
    pararLeitura();
    if (pref.modo !== "qr" || !$("painel-qr").hidden) return;
    leitura = setInterval(async () => {
      if (ocupado || !cameraPronta() || !$("painel-qr").hidden) return;
      ocupado = true;
      try {
        const texto = await lerQuadro(video, video.videoWidth, video.videoHeight, false);
        if (texto) { pararLeitura(); if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(40); mostrarQr(texto); }
      } finally {
        ocupado = false;
      }
    }, 180);
  }
  function pararLeitura() { if (leitura) clearInterval(leitura); leitura = null; }

  function botao(texto, principal, aoClicar) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "zt-botao" + (principal ? " zt-botao--principal" : "");
    b.textContent = texto;
    b.addEventListener("click", aoClicar);
    return b;
  }
  function campo(rotulo, valor) {
    const div = document.createElement("div");
    div.className = "campo";
    const s = document.createElement("span");
    s.textContent = rotulo;
    const v = document.createElement("strong");
    v.textContent = valor || "—";
    div.append(s, v);
    return div;
  }
  async function copiar(texto, aviso) {
    try {
      await navigator.clipboard.writeText(texto);
    } catch (e) {
      const t = document.createElement("textarea");
      t.value = texto;
      document.body.append(t);
      t.select();
      const ok = document.execCommand("copy");
      t.remove();
      if (!ok) { ZT.aviso("Não consegui copiar."); return; }
    }
    ZT.aviso(aviso || "Copiado.");
  }
  // Abre fora do app: no Android o sistema escolhe o app (navegador, telefone, e-mail); no computador, o navegador.
  function abrirFora(url) {
    if (ZT.nativo) location.href = url;
    else window.open(url, "_blank", "noopener,noreferrer");
  }

  function mostrarQr(bruto) {
    const q = Qr.interpretar(bruto);
    $("qr-tipo").textContent = Qr.NOMES[q.tipo] || "Texto";
    const det = $("qr-detalhes");
    const acoes = $("qr-acoes");
    det.replaceChildren();
    acoes.replaceChildren();
    const valor = document.createElement("p");
    valor.className = "valor";
    if (q.tipo === "link") {
      det.append(campo("Site", q.dominio));
      valor.textContent = q.url;
      det.append(valor);
      if (q.url.startsWith("http:")) {
        const a = document.createElement("p");
        a.className = "alerta";
        a.textContent = "Este link não usa conexão segura (https).";
        det.append(a);
      }
      acoes.append(botao("Abrir link", true, () => abrirFora(q.url)), botao("Copiar", false, () => copiar(q.url, "Link copiado.")));
    } else if (q.tipo === "wifi") {
      det.append(campo("Rede", q.rede), campo("Senha", q.senha ? q.senha : "sem senha"), campo("Segurança", q.seguranca === "aberta" ? "aberta" : q.seguranca));
      if (q.senha) acoes.append(botao("Copiar senha", true, () => copiar(q.senha, "Senha copiada.")));
      acoes.append(botao("Copiar rede", !q.senha, () => copiar(q.rede, "Nome da rede copiado.")));
    } else if (q.tipo === "email") {
      det.append(campo("E-mail", q.email));
      if (q.email) acoes.append(botao("Escrever e-mail", true, () => abrirFora("mailto:" + encodeURIComponent(q.email).replace("%40", "@"))));
      acoes.append(botao("Copiar", !q.email, () => copiar(q.email || q.texto)));
    } else if (q.tipo === "telefone" || q.tipo === "sms") {
      det.append(campo("Telefone", q.telefone));
      if (q.mensagem) { valor.textContent = q.mensagem; det.append(valor); }
      if (q.telefone) acoes.append(botao("Ligar", true, () => abrirFora("tel:" + q.telefone)));
      acoes.append(botao("Copiar número", !q.telefone, () => copiar(q.telefone || q.texto, "Número copiado.")));
    } else if (q.tipo === "local") {
      det.append(campo("Latitude", String(q.latitude)), campo("Longitude", String(q.longitude)));
      acoes.append(
        botao("Abrir no mapa", true, () => abrirFora(`https://www.openstreetmap.org/?mlat=${q.latitude}&mlon=${q.longitude}#map=17/${q.latitude}/${q.longitude}`)),
        botao("Copiar", false, () => copiar(`${q.latitude}, ${q.longitude}`, "Coordenadas copiadas.")));
    } else if (q.tipo === "contato") {
      det.append(campo("Nome", q.nome), campo("Telefone", q.telefone));
      acoes.append(botao("Copiar contato", true, () => copiar(q.texto, "Contato copiado.")));
    } else if (q.tipo === "pix") {
      valor.textContent = q.texto;
      det.append(valor);
      const a = document.createElement("p");
      a.className = "alerta";
      a.textContent = "Confira o valor e quem recebe no app do seu banco antes de pagar.";
      det.append(a);
      acoes.append(botao("Copiar código Pix", true, () => copiar(q.texto, "Código Pix copiado. Cole no app do banco.")));
    } else {
      valor.textContent = q.texto || "(vazio)";
      det.append(valor);
      acoes.append(botao("Copiar texto", true, () => copiar(q.texto, "Texto copiado.")));
    }
    $("painel-qr").hidden = false;
  }
  $("qr-outro").addEventListener("click", () => { $("painel-qr").hidden = true; iniciarLeitura(); });

  // ---------- Abrir imagem do aparelho ----------
  $("abrir-imagem").addEventListener("click", () => { menu(false); $("arquivo").click(); });
  $("arquivo").addEventListener("change", async () => {
    const arquivo = $("arquivo").files[0];
    $("arquivo").value = "";
    if (!arquivo) return;
    let bitmap;
    try {
      bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
    } catch (e) {
      ZT.aviso("Não consegui abrir essa imagem.");
      return;
    }
    const f = Math.min(1, MAX_LADO / Math.max(bitmap.width, bitmap.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bitmap.width * f);
    c.height = Math.round(bitmap.height * f);
    c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
    if (bitmap.close) bitmap.close();
    if (pref.modo === "qr") {
      const texto = await lerQuadro(c, c.width, c.height, true);
      if (texto) { pararLeitura(); mostrarQr(texto); } else ZT.aviso("Não achei um QR code nessa imagem.");
    } else if (pref.modo === "documento") abrirAjuste(c);
    else abrirFoto(c);
  });

  // ---------- Salvar ----------
  function carimbo() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  }
  const paraBlob = (canvas, tipo, qualidade) => new Promise((ok, erro) => canvas.toBlob((b) => (b ? ok(b) : erro(new Error("sem imagem"))), tipo, qualidade));
  const paraBase64 = (blob) => new Promise((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1] || "");
    r.onerror = () => erro(r.error);
    r.readAsDataURL(blob);
  });
  function pluginGaleria() {
    const C = window.Capacitor;
    if (!C) return null;
    if (C.Plugins && C.Plugins.Galeria) return C.Plugins.Galeria;
    if (typeof C.registerPlugin === "function") return C.registerPlugin("Galeria");
    return null;
  }
  async function salvarArquivo(blob, nome, tipo) {
    if (ZT.nativo) {
      const galeria = pluginGaleria();
      if (!galeria) { ZT.aviso("Não consegui salvar no aparelho."); return false; }
      try {
        const r = await galeria.salvar({ dados: await paraBase64(blob), nome, tipo });
        ZT.aviso(`Salvo em ${(r && r.local) || (tipo === "application/pdf" ? "Download" : "Galeria")}.`);
        return true;
      } catch (e) {
        ZT.aviso((e && e.message) || "Não consegui salvar no aparelho.");
        return false;
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nome;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    ZT.aviso(`${tipo === "application/pdf" ? "PDF" : "Foto"} ${nome} salvo.`);
    return true;
  }

  // ---------- Menu e teclado ----------
  function menu(aberto) {
    $("menu").hidden = !aberto;
    $("abrir-menu").setAttribute("aria-expanded", String(aberto));
  }
  $("abrir-menu").addEventListener("click", (e) => { e.stopPropagation(); menu($("menu").hidden); });
  document.addEventListener("click", (e) => { if (!e.target.closest(".menu-caixa")) menu(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!$("menu").hidden) menu(false);
      else if (!$("painel-qr").hidden) $("qr-outro").click();
      else if (!$("painel-foto").hidden) descartarFoto();
      else if (!$("painel-ajuste").hidden) $("voltar-ajuste").click();
      else if (!$("painel-paginas").hidden) fecharPainel();
      return;
    }
    // Espaço ou Enter tira a foto quando nada mais está em foco.
    if ((e.key === " " || e.key === "Enter") && painelAberto() === null && $("painel-qr").hidden &&
        (document.activeElement === document.body || document.activeElement === video)) {
      e.preventDefault();
      if (!$("obturador").hidden) $("obturador").click();
    }
  });

  // ---------- Começo ----------
  desenharGrade();
  desenharTemporizador();
  trocarModo(pref.modo);
  iniciarCamera();
})();
