// Monta um PDF com uma página por imagem JPEG, sem bibliotecas. Usado pelo app (window.CameraPdf) e pelos testes.
// Cada página tem o tamanho A4 (retrato ou paisagem, conforme a imagem) e a imagem centralizada, sem cortar.
(function (raiz) {
  "use strict";
  const A4 = [595.28, 841.89];

  // Lê largura e altura do cabeçalho do JPEG (marcador SOF).
  function tamanhoJpeg(b) {
    if (!(b[0] === 0xff && b[1] === 0xd8)) throw new Error("Imagem não é JPEG.");
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
      const tam = (b[i + 2] << 8) | b[i + 3];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
        return { altura: (b[i + 5] << 8) | b[i + 6], largura: (b[i + 7] << 8) | b[i + 8], componentes: b[i + 9] };
      }
      i += 2 + tam;
    }
    throw new Error("JPEG sem tamanho.");
  }

  const num = (n) => (Math.round(n * 100) / 100).toString();

  function criar(jpegs, titulo) {
    const enc = new TextEncoder();
    const partes = [];
    let tamanho = 0;
    const offsets = [];
    const add = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; partes.push(b); tamanho += b.length; };
    const obj = (n, corpo) => { offsets[n] = tamanho; add(`${n} 0 obj\n`); corpo(); add("\nendobj\n"); };

    const n = jpegs.length;
    if (!n) throw new Error("Nenhuma página.");
    // 1 catálogo, 2 páginas, 3 info; por página: página, conteúdo, imagem
    const idPagina = (i) => 4 + i * 3;
    // Cabeçalho com bytes acima de 127 no comentário, para os leitores tratarem o arquivo como binário.
    add(new Uint8Array([...enc.encode("%PDF-1.4\n%"), 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    obj(1, () => add("<< /Type /Catalog /Pages 2 0 R >>"));
    obj(2, () => add(`<< /Type /Pages /Count ${n} /Kids [${jpegs.map((_, i) => `${idPagina(i)} 0 R`).join(" ")}] >>`));
    const seguro = String(titulo || "Documento").replace(/[^\w .,-]/g, "").slice(0, 80) || "Documento";
    obj(3, () => add(`<< /Title (${seguro}) /Producer (Camera ZinidTech) >>`));

    jpegs.forEach((bytes, i) => {
      const t = tamanhoJpeg(bytes);
      const deitada = t.largura > t.altura;
      const [pw, ph] = deitada ? [A4[1], A4[0]] : A4;
      const escala = Math.min(pw / t.largura, ph / t.altura);
      const w = t.largura * escala, h = t.altura * escala;
      const x = (pw - w) / 2, y = (ph - h) / 2;
      const p = idPagina(i);
      obj(p, () => add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(pw)} ${num(ph)}] /Resources << /XObject << /Im${i} ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`));
      const conteudo = `q ${num(w)} 0 0 ${num(h)} ${num(x)} ${num(y)} cm /Im${i} Do Q`;
      obj(p + 1, () => add(`<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`));
      const cor = t.componentes === 1 ? "/DeviceGray" : t.componentes === 4 ? "/DeviceCMYK" : "/DeviceRGB";
      obj(p + 2, () => {
        add(`<< /Type /XObject /Subtype /Image /Width ${t.largura} /Height ${t.altura} /ColorSpace ${cor} /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);
        add(bytes);
        add("\nendstream");
      });
    });

    const total = 4 + n * 3;
    const inicioXref = tamanho;
    let xref = `xref\n0 ${total}\n0000000000 65535 f \n`;
    for (let k = 1; k < total; k++) xref += `${String(offsets[k]).padStart(10, "0")} 00000 n \n`;
    add(xref);
    add(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`);

    const saida = new Uint8Array(tamanho);
    let pos = 0;
    for (const p of partes) { saida.set(p, pos); pos += p.length; }
    return saida;
  }

  const api = { criar, tamanhoJpeg, A4 };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.CameraPdf = api;
})(typeof window !== "undefined" ? window : globalThis);
