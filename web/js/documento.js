// Contas do scanner de documentos, sem tela: achar as bordas da folha, endireitar a perspectiva e realçar o texto.
// Trabalha com objetos no formato do ImageData ({ width, height, data }). Usado pelo app (window.CameraDocumento) e pelos testes.
(function (raiz) {
  "use strict";

  // ---------- Perspectiva ----------
  // Resolve A·x = b (Gauss com pivô parcial).
  function resolver(A, b) {
    const n = b.length;
    const M = A.map((linha, i) => [...linha, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let l = c + 1; l < n; l++) if (Math.abs(M[l][c]) > Math.abs(M[p][c])) p = l;
      if (Math.abs(M[p][c]) < 1e-12) throw new Error("Cantos alinhados demais.");
      [M[c], M[p]] = [M[p], M[c]];
      for (let l = c + 1; l < n; l++) {
        const f = M[l][c] / M[c][c];
        for (let k = c; k <= n; k++) M[l][k] -= f * M[c][k];
      }
    }
    const x = new Array(n).fill(0);
    for (let l = n - 1; l >= 0; l--) {
      let s = M[l][n];
      for (let k = l + 1; k < n; k++) s -= M[l][k] * x[k];
      x[l] = s / M[l][l];
    }
    return x;
  }

  // Homografia que leva os 4 pontos de "de" para os 4 de "para" ([{x, y}] na mesma ordem).
  function homografia(de, para) {
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const { x, y } = de[i], { x: u, y: v } = para[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    const h = resolver(A, b);
    return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
  }

  function aplicar(H, x, y) {
    const w = H[6] * x + H[7] * y + H[8];
    return { x: (H[0] * x + H[1] * y + H[2]) / w, y: (H[3] * x + H[4] * y + H[5]) / w };
  }

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // Tamanho da folha endireitada a partir dos cantos (sup. esq., sup. dir., inf. dir., inf. esq.).
  function tamanhoSaida(cantos, maximo) {
    const [a, b, c, d] = cantos;
    let w = Math.max(dist(a, b), dist(d, c));
    let h = Math.max(dist(a, d), dist(b, c));
    const lim = maximo || 2400;
    const f = Math.min(1, lim / Math.max(w, h));
    return { largura: Math.max(1, Math.round(w * f)), altura: Math.max(1, Math.round(h * f)) };
  }

  // Endireita a folha: para cada pixel da saída, busca o ponto da foto (com interpolação bilinear).
  function endireitar(origem, cantos, largura, altura) {
    const destino = [{ x: 0, y: 0 }, { x: largura - 1, y: 0 }, { x: largura - 1, y: altura - 1 }, { x: 0, y: altura - 1 }];
    const H = homografia(destino, cantos);
    const { width: W, height: Ht, data: src } = origem;
    const out = new Uint8ClampedArray(largura * altura * 4);
    for (let y = 0; y < altura; y++) {
      for (let x = 0; x < largura; x++) {
        const p = aplicar(H, x, y);
        const px = Math.min(Math.max(p.x, 0), W - 1), py = Math.min(Math.max(p.y, 0), Ht - 1);
        const x0 = Math.floor(px), y0 = Math.floor(py);
        const x1 = Math.min(x0 + 1, W - 1), y1 = Math.min(y0 + 1, Ht - 1);
        const fx = px - x0, fy = py - y0;
        const i00 = (y0 * W + x0) * 4, i10 = (y0 * W + x1) * 4, i01 = (y1 * W + x0) * 4, i11 = (y1 * W + x1) * 4;
        const o = (y * largura + x) * 4;
        for (let k = 0; k < 3; k++) {
          const topo = src[i00 + k] * (1 - fx) + src[i10 + k] * fx;
          const base = src[i01 + k] * (1 - fx) + src[i11 + k] * fx;
          out[o + k] = topo * (1 - fy) + base * fy;
        }
        out[o + 3] = 255;
      }
    }
    return { width: largura, height: altura, data: out };
  }

  // ---------- Bordas da folha ----------
  const luz = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];

  // Limiar de Otsu num histograma de 256 tons.
  function otsu(hist, total) {
    let soma = 0;
    for (let t = 0; t < 256; t++) soma += t * hist[t];
    let somaB = 0, pesoB = 0, melhor = 0, limiar = 127;
    for (let t = 0; t < 256; t++) {
      pesoB += hist[t];
      if (!pesoB) continue;
      const pesoF = total - pesoB;
      if (!pesoF) break;
      somaB += t * hist[t];
      const mB = somaB / pesoB, mF = (soma - somaB) / pesoF;
      const v = pesoB * pesoF * (mB - mF) * (mB - mF);
      if (v > melhor) { melhor = v; limiar = t; }
    }
    return limiar;
  }

  // Cantos padrão: um retângulo com margem, para o usuário ajustar.
  function cantosPadrao(w, h, margem) {
    const m = margem == null ? 0.08 : margem;
    return [{ x: w * m, y: h * m }, { x: w * (1 - m), y: h * m }, { x: w * (1 - m), y: h * (1 - m) }, { x: w * m, y: h * (1 - m) }];
  }

  // Acha a folha como a maior área clara ligada (papel sobre mesa mais escura) e pega os quatro cantos extremos.
  // Devolve { cantos, achou }. Se não achar algo com cara de folha, devolve os cantos padrão.
  function acharFolha(img) {
    const { width: W, height: H, data } = img;
    const passo = Math.max(1, Math.round(Math.max(W, H) / 220));
    const w = Math.floor(W / passo), h = Math.floor(H / passo);
    const tons = new Uint8Array(w * h);
    const hist = new Array(256).fill(0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = Math.round(luz(data, ((y * passo) * W + x * passo) * 4));
      tons[y * w + x] = t; hist[t]++;
    }
    const limiar = otsu(hist, w * h);
    const marca = new Int32Array(w * h).fill(-1);
    let melhor = { tam: 0, id: -1 };
    const fila = new Int32Array(w * h);
    let id = 0;
    for (let i = 0; i < w * h; i++) {
      if (marca[i] !== -1 || tons[i] <= limiar) continue;
      let ini = 0, fim = 0; fila[fim++] = i; marca[i] = id;
      let tam = 0, tocaBorda = 0;
      while (ini < fim) {
        const p = fila[ini++]; tam++;
        const px = p % w, py = (p / w) | 0;
        if (px === 0 || py === 0 || px === w - 1 || py === h - 1) tocaBorda++;
        const viz = [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, py > 0 ? p - w : -1, py < h - 1 ? p + w : -1];
        for (const q of viz) if (q >= 0 && marca[q] === -1 && tons[q] > limiar) { marca[q] = id; fila[fim++] = q; }
      }
      if (tam > melhor.tam) melhor = { tam, id, tocaBorda };
      id++;
    }
    const fracao = melhor.tam / (w * h);
    if (melhor.id < 0 || fracao < 0.12 || fracao > 0.97) return { cantos: cantosPadrao(W, H), achou: false };
    // Cantos extremos: menor x+y, maior x−y, maior x+y, menor x−y.
    let se = null, sd = null, id_ = null, ie = null;
    for (let i = 0; i < w * h; i++) {
      if (marca[i] !== melhor.id) continue;
      const x = i % w, y = (i / w) | 0;
      if (!se || x + y < se.x + se.y) se = { x, y };
      if (!sd || x - y > sd.x - sd.y) sd = { x, y };
      if (!id_ || x + y > id_.x + id_.y) id_ = { x, y };
      if (!ie || x - y < ie.x - ie.y) ie = { x, y };
    }
    const esc = (p) => ({ x: Math.min(W - 1, (p.x + 0.5) * passo), y: Math.min(H - 1, (p.y + 0.5) * passo) });
    const cantos = [se, sd, id_, ie].map(esc);
    // Área do quadrilátero (fórmula do laço); folha muito torta ou pequena demais volta ao padrão.
    let area = 0;
    for (let k = 0; k < 4; k++) { const a = cantos[k], b = cantos[(k + 1) % 4]; area += a.x * b.y - b.x * a.y; }
    if (Math.abs(area) / 2 < W * H * 0.1) return { cantos: cantosPadrao(W, H), achou: false };
    return { cantos, achou: true };
  }

  // ---------- Realce ----------
  // modo "cor": estica o contraste de cada canal; "cinza": tons de cinza com contraste; "documento": fundo branco e texto preto.
  function realcar(img, modo) {
    const { width: W, height: H } = img;
    const d = new Uint8ClampedArray(img.data);
    if (modo === "original") return { width: W, height: H, data: d };
    const n = W * H;
    if (modo === "cor") {
      for (let k = 0; k < 3; k++) {
        const hist = new Array(256).fill(0);
        for (let i = 0; i < n; i++) hist[d[i * 4 + k]]++;
        const [lo, hi] = percentis(hist, n, 0.01, 0.99);
        const f = 255 / Math.max(1, hi - lo);
        for (let i = 0; i < n; i++) d[i * 4 + k] = (d[i * 4 + k] - lo) * f;
      }
      return { width: W, height: H, data: d };
    }
    const cinza = new Float32Array(n);
    for (let i = 0; i < n; i++) cinza[i] = luz(d, i * 4);
    if (modo === "cinza") {
      const hist = new Array(256).fill(0);
      for (let i = 0; i < n; i++) hist[Math.round(cinza[i])]++;
      const [lo, hi] = percentis(hist, n, 0.01, 0.99);
      const f = 255 / Math.max(1, hi - lo);
      for (let i = 0; i < n; i++) { const v = (cinza[i] - lo) * f; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; }
      return { width: W, height: H, data: d };
    }
    // "documento": divide cada pixel pela luz do fundo em volta (tira sombra e papel amarelado) e reforça o preto.
    const fundo = mediaLocal(cinza, W, H, Math.max(8, Math.round(Math.max(W, H) / 24)));
    for (let i = 0; i < n; i++) {
      let v = (cinza[i] / Math.max(1, fundo[i])) * 255;
      v = v >= 235 ? 255 : Math.pow(Math.max(0, v) / 235, 1.8) * 235;
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
    }
    return { width: W, height: H, data: d };
  }

  function percentis(hist, n, a, b) {
    let acc = 0, lo = 0, hi = 255;
    for (let t = 0; t < 256; t++) { acc += hist[t]; if (acc >= n * a) { lo = t; break; } }
    acc = 0;
    for (let t = 255; t >= 0; t--) { acc += hist[t]; if (acc >= n * (1 - b)) { hi = t; break; } }
    return hi > lo ? [lo, hi] : [0, 255];
  }

  // Média numa janela quadrada (imagem integral): é a luz do papel em volta de cada pixel.
  function mediaLocal(v, W, H, r) {
    const I = new Float64Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) {
      let linha = 0;
      for (let x = 0; x < W; x++) { linha += v[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + linha; }
    }
    const out = new Float32Array(W * H);
    for (let y = 0; y < H; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
      for (let x = 0; x < W; x++) {
        const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1);
        const soma = I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0];
        out[y * W + x] = soma / ((x1 - x0) * (y1 - y0));
      }
    }
    return out;
  }

  // Gira a imagem 90° no sentido horário.
  function girar(img) {
    const { width: W, height: H, data } = img;
    const out = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const s = (y * W + x) * 4, t = (x * H + (H - 1 - y)) * 4;
      out[t] = data[s]; out[t + 1] = data[s + 1]; out[t + 2] = data[s + 2]; out[t + 3] = data[s + 3];
    }
    return { width: H, height: W, data: out };
  }

  const api = { homografia, aplicar, tamanhoSaida, endireitar, acharFolha, cantosPadrao, realcar, girar, otsu };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.CameraDocumento = api;
})(typeof window !== "undefined" ? window : globalThis);
