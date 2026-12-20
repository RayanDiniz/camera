// Testes do PDF montado pela Câmera. Rode com: npm test
const { test } = require("node:test");
const assert = require("node:assert/strict");
const P = require("../web/js/pdf.js");

// JPEGs pequenos de verdade: 8 x 6 colorido e 4 x 10 em tons de cinza.
const COR = Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAGAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDyWiiivLPuT//Z", "base64");
const CINZA = Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAAKAAQBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/ACiv/9k=", "base64");

test("lê o tamanho e as cores do JPEG", () => {
  assert.deepEqual(P.tamanhoJpeg(COR), { largura: 8, altura: 6, componentes: 3 });
  assert.deepEqual(P.tamanhoJpeg(CINZA), { largura: 4, altura: 10, componentes: 1 });
  assert.throws(() => P.tamanhoJpeg(Buffer.from("não é jpeg")));
});

test("monta um PDF com uma página por imagem e índice correto", () => {
  const pdf = Buffer.from(P.criar([COR, CINZA], "Contrato de aluguel"));
  const texto = pdf.toString("latin1");
  assert.ok(texto.startsWith("%PDF-1.4"));
  assert.ok(texto.trimEnd().endsWith("%%EOF"));
  assert.match(texto, /\/Type \/Pages \/Count 2/);
  assert.match(texto, /\/ColorSpace \/DeviceRGB/);
  assert.match(texto, /\/ColorSpace \/DeviceGray/);
  assert.match(texto, /\/Title \(Contrato de aluguel\)/);
  // Imagem deitada vira página A4 deitada; em pé, A4 em pé.
  assert.match(texto, /\/MediaBox \[0 0 841\.89 595\.28\]/);
  assert.match(texto, /\/MediaBox \[0 0 595\.28 841\.89\]/);
  // Cada entrada do xref aponta para o começo do objeto certo.
  const inicio = Number(/startxref\n(\d+)/.exec(texto)[1]);
  const linhas = texto.slice(inicio).split("\n");
  const total = Number(linhas[1].split(" ")[1]);
  for (let n = 1; n < total; n++) {
    const pos = Number(linhas[2 + n].slice(0, 10));
    assert.equal(texto.slice(pos, pos + `${n} 0 obj`.length), `${n} 0 obj`);
  }
});

test("título com parênteses ou barras não quebra o PDF", () => {
  const texto = Buffer.from(P.criar([COR], "a) b\\ (c")).toString("latin1");
  assert.match(texto, /\/Title \(a b c\)/);
  assert.throws(() => P.criar([]));
});
