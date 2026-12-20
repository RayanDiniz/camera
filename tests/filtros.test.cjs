// Testes da lista de filtros. Rode com: npm test
const { test } = require("node:test");
const assert = require("node:assert/strict");
const F = require("../web/js/filtros.js");

test("filtros têm id único, nome e CSS só com funções de filtro conhecidas", () => {
  const ids = new Set();
  for (const f of F.FILTROS) {
    assert.ok(!ids.has(f.id)); ids.add(f.id);
    assert.ok(f.nome);
    if (f.css !== "none") assert.match(f.css, /^((grayscale|sepia|saturate|contrast|brightness|hue-rotate)\(-?[\d.]+(deg)?\)\s*)+$/);
  }
  assert.equal(F.porId("nao-existe").id, "original");
  assert.equal(F.porId("pb").nome, "P&B");
});
