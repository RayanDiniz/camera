// Filtros de foto da Câmera: o mesmo texto de filtro CSS serve para a prévia ao vivo e para a foto salva.
// Usado pelo app (window.CameraFiltros) e pelos testes.
(function (raiz) {
  "use strict";
  const FILTROS = [
    { id: "original", nome: "Original", css: "none" },
    { id: "vivido", nome: "Vívido", css: "saturate(1.45) contrast(1.08)" },
    { id: "quente", nome: "Quente", css: "sepia(0.22) saturate(1.3) hue-rotate(-8deg) brightness(1.03)" },
    { id: "frio", nome: "Frio", css: "saturate(1.05) hue-rotate(12deg) brightness(1.03) contrast(1.02)" },
    { id: "suave", nome: "Suave", css: "brightness(1.08) contrast(0.88) saturate(0.85)" },
    { id: "drama", nome: "Drama", css: "contrast(1.35) saturate(0.85) brightness(0.95)" },
    { id: "pb", nome: "P&B", css: "grayscale(1) contrast(1.1)" },
    { id: "noir", nome: "Noir", css: "grayscale(1) contrast(1.55) brightness(0.92)" },
    { id: "sepia", nome: "Sépia", css: "sepia(0.85) contrast(1.05)" },
    { id: "retro", nome: "Retrô", css: "sepia(0.35) saturate(1.4) contrast(0.9) hue-rotate(-12deg)" },
  ];
  const porId = (id) => FILTROS.find((f) => f.id === id) || FILTROS[0];
  const api = { FILTROS, porId };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.CameraFiltros = api;
})(typeof window !== "undefined" ? window : globalThis);
