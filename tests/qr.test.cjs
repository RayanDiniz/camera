// Testes de como a Câmera entende o conteúdo de um QR code. Rode com: npm test
const { test } = require("node:test");
const assert = require("node:assert/strict");
const Q = require("../web/js/qr.js");

test("links http e https podem ser abertos", () => {
  const q = Q.interpretar("https://zinidtech.com.br/apps");
  assert.equal(q.tipo, "link");
  assert.equal(q.dominio, "zinidtech.com.br");
  assert.equal(Q.interpretar("http://exemplo.com").tipo, "link");
});

test("javascript:, data: e links com usuário escondido não viram link", () => {
  assert.equal(Q.interpretar("javascript:alert(1)").tipo, "texto");
  assert.equal(Q.interpretar("data:text/html,<b>oi</b>").tipo, "texto");
  assert.equal(Q.interpretar("https://banco.com.br@golpe.example/").tipo, "texto");
  assert.equal(Q.interpretar("file:///etc/passwd").tipo, "texto");
});

test("Wi-Fi com nome, senha e caracteres escapados", () => {
  const q = Q.interpretar("WIFI:T:WPA;S:Casa\\;Rayan;P:se\\:nha;H:false;;");
  assert.equal(q.tipo, "wifi");
  assert.equal(q.rede, "Casa;Rayan");
  assert.equal(q.senha, "se:nha");
  assert.equal(q.seguranca, "WPA");
  assert.equal(Q.interpretar("WIFI:T:nopass;S:Aberta;;").seguranca, "aberta");
});

test("e-mail, telefone, SMS, localização, contato e Pix", () => {
  assert.equal(Q.interpretar("mailto:contato@zinidtech.com.br?subject=Oi").email, "contato@zinidtech.com.br");
  assert.equal(Q.interpretar("tel:+55 (98) 99999-0000").telefone, "+5598999990000");
  const s = Q.interpretar("SMSTO:+5598999990000:Olá: tudo bem?");
  assert.equal(s.tipo, "sms");
  assert.equal(s.mensagem, "Olá: tudo bem?");
  const g = Q.interpretar("geo:-2.53,-44.30");
  assert.deepEqual([g.tipo, g.latitude, g.longitude], ["local", -2.53, -44.3]);
  const c = Q.interpretar("BEGIN:VCARD\nVERSION:3.0\nFN:Rayan Diniz\nTEL;TYPE=CELL:+5598999990000\nEND:VCARD");
  assert.deepEqual([c.tipo, c.nome, c.telefone], ["contato", "Rayan Diniz", "+5598999990000"]);
  assert.equal(Q.interpretar("00020126360014br.gov.bcb.pix0114+5598999990000520400005303986540510.005802BR6304ABCD").tipo, "pix");
});

test("texto comum, vazio e muito longo", () => {
  assert.equal(Q.interpretar("Bom dia").tipo, "texto");
  assert.equal(Q.interpretar("").texto, "");
  assert.equal(Q.interpretar(null).tipo, "texto");
  assert.equal(Q.interpretar("a".repeat(10000)).texto.length, 4000);
});
