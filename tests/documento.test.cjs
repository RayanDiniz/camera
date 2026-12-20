// Testes do scanner de documentos: perspectiva, bordas da folha e realce. Rode com: npm test
const { test } = require("node:test");
const assert = require("node:assert/strict");
const D = require("../web/js/documento.js");

const perto = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

// Imagem sintética: fundo escuro com uma "folha" clara (quadrilátero) desenhada.
function cena(W, H, cantos, fundo = 40, folha = 235) {
  const data = new Uint8ClampedArray(W * H * 4);
  const dentro = (x, y) => {
    let s = 0;
    for (let i = 0; i < 4; i++) {
      const a = cantos[i], b = cantos[(i + 1) % 4];
      const c = (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
      if (c !== 0) { if (s === 0) s = Math.sign(c); else if (Math.sign(c) !== s) return false; }
    }
    return true;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = dentro(x, y) ? folha : fundo;
    const i = (y * W + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
  }
  return { width: W, height: H, data };
}

test("homografia leva cada canto para o seu lugar", () => {
  const de = [{ x: 10, y: 20 }, { x: 300, y: 5 }, { x: 320, y: 400 }, { x: 0, y: 380 }];
  const para = [{ x: 0, y: 0 }, { x: 99, y: 0 }, { x: 99, y: 149 }, { x: 0, y: 149 }];
  const H = D.homografia(de, para);
  de.forEach((p, i) => { const q = D.aplicar(H, p.x, p.y); perto(q.x, para[i].x, 1e-6); perto(q.y, para[i].y, 1e-6); });
  assert.throws(() => D.homografia([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }], para));
});

test("acha a folha clara sobre a mesa escura", () => {
  const cantos = [{ x: 60, y: 40 }, { x: 330, y: 70 }, { x: 310, y: 450 }, { x: 40, y: 420 }];
  const r = D.acharFolha(cena(400, 500, cantos));
  assert.equal(r.achou, true);
  r.cantos.forEach((p, i) => { assert.ok(Math.hypot(p.x - cantos[i].x, p.y - cantos[i].y) < 12, `canto ${i}: ${JSON.stringify(p)}`); });
});

test("sem folha à vista, devolve um retângulo para ajustar", () => {
  const r = D.acharFolha(cena(300, 300, [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]));
  assert.equal(r.achou, false);
  assert.equal(r.cantos.length, 4);
});

test("endireitar transforma a folha torta numa imagem só de papel", () => {
  const cantos = [{ x: 60, y: 40 }, { x: 330, y: 70 }, { x: 310, y: 450 }, { x: 40, y: 420 }];
  const img = cena(400, 500, cantos);
  const t = D.tamanhoSaida(cantos, 400);
  const out = D.endireitar(img, cantos, t.largura, t.altura);
  assert.equal(out.width, t.largura);
  let claros = 0;
  for (let i = 0; i < out.data.length; i += 4) if (out.data[i] > 200) claros++;
  assert.ok(claros / (out.width * out.height) > 0.95, "quase tudo deve ser papel");
});

test("realce de documento deixa o papel branco e mantém o texto escuro", () => {
  // Papel cinza-amarelado (180) com uma faixa de "texto" (60) no meio.
  const W = 120, H = 80, data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = y >= 36 && y < 44 && x > 20 && x < 100 ? 60 : 180;
    const i = (y * W + x) * 4; data[i] = v; data[i + 1] = v; data[i + 2] = v - 20; data[i + 3] = 255;
  }
  const r = D.realcar({ width: W, height: H, data }, "documento");
  const px = (x, y) => r.data[(y * W + x) * 4];
  assert.equal(px(5, 5), 255);
  assert.ok(px(60, 40) < 80, `texto ficou ${px(60, 40)}`);
  assert.deepEqual(D.realcar({ width: W, height: H, data }, "original").data, data);
});

test("girar 90° troca largura e altura e leva o canto certo", () => {
  const data = new Uint8ClampedArray(2 * 3 * 4);
  data[0] = 9; // pixel (0,0)
  const g = D.girar({ width: 2, height: 3, data });
  assert.deepEqual([g.width, g.height], [3, 2]);
  assert.equal(g.data[(0 * 3 + 2) * 4], 9); // (0,0) vai para (H-1, 0)
});
