// Entende o conteúdo de um QR code sem tela: link, Wi-Fi, e-mail, telefone, SMS, localização ou texto.
// Usado pelo app (window.CameraQr) e pelos testes (require). Só links http e https podem ser abertos.
(function (raiz) {
  "use strict";
  const MAX = 4000;

  // Campos do Wi-Fi: WIFI:T:WPA;S:Minha rede;P:senha;H:false;;  (\ escapa ; , : e \)
  function lerCamposWifi(corpo) {
    const campos = {};
    let chave = "";
    let valor = "";
    let lendoValor = false;
    for (let i = 0; i < corpo.length; i++) {
      const c = corpo[i];
      if (c === "\\" && i + 1 < corpo.length) { (lendoValor ? (valor += corpo[++i]) : (chave += corpo[++i])); continue; }
      if (!lendoValor && c === ":") { lendoValor = true; continue; }
      if (c === ";") {
        if (chave) campos[chave.toUpperCase()] = valor;
        chave = ""; valor = ""; lendoValor = false;
        continue;
      }
      if (lendoValor) valor += c; else chave += c;
    }
    if (chave) campos[chave.toUpperCase()] = valor;
    return campos;
  }

  function linkSeguro(texto) {
    try {
      const u = new URL(texto);
      if (u.protocol !== "http:" && u.protocol !== "https:") return null;
      if (u.username || u.password) return null; // https://banco.com@golpe.com engana quem lê
      return u;
    } catch (e) {
      return null;
    }
  }

  function interpretar(bruto) {
    const texto = String(bruto == null ? "" : bruto).slice(0, MAX).trim();
    if (!texto) return { tipo: "texto", texto: "" };
    const minusculo = texto.toLowerCase();

    const u = linkSeguro(texto);
    if (u) return { tipo: "link", texto, url: u.href, dominio: u.hostname };

    if (minusculo.startsWith("wifi:")) {
      const c = lerCamposWifi(texto.slice(5));
      const seg = (c.T || "").toUpperCase();
      return { tipo: "wifi", texto, rede: c.S || "", senha: c.P || "", seguranca: seg === "NOPASS" || seg === "" && !c.P ? "aberta" : seg || "WPA", oculta: (c.H || "").toLowerCase() === "true" };
    }
    if (minusculo.startsWith("mailto:")) {
      const resto = texto.slice(7);
      const email = decodeURIComponent(resto.split("?")[0] || "");
      return { tipo: "email", texto, email };
    }
    if (minusculo.startsWith("matmsg:")) {
      const c = lerCamposWifi(texto.slice(7));
      return { tipo: "email", texto, email: c.TO || "" };
    }
    if (minusculo.startsWith("tel:")) return { tipo: "telefone", texto, telefone: texto.slice(4).replace(/[^\d+]/g, "") };
    if (minusculo.startsWith("smsto:") || minusculo.startsWith("sms:")) {
      const partes = texto.replace(/^sms(to)?:/i, "").split(":");
      return { tipo: "sms", texto, telefone: (partes[0] || "").replace(/[^\d+]/g, ""), mensagem: partes.slice(1).join(":") };
    }
    if (minusculo.startsWith("geo:")) {
      const m = /^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i.exec(texto);
      if (m) return { tipo: "local", texto, latitude: Number(m[1]), longitude: Number(m[2]) };
    }
    if (minusculo.startsWith("begin:vcard")) {
      const nome = /^FN[^:]*:(.*)$/im.exec(texto);
      const tel = /^TEL[^:]*:(.*)$/im.exec(texto);
      return { tipo: "contato", texto, nome: nome ? nome[1].trim() : "", telefone: tel ? tel[1].trim() : "" };
    }
    // Pix copia e cola: começa com 000201 e traz o identificador br.gov.bcb.pix
    if (/^000201/.test(texto) && minusculo.includes("br.gov.bcb.pix")) return { tipo: "pix", texto };
    return { tipo: "texto", texto };
  }

  const NOMES = { link: "Link", wifi: "Rede Wi-Fi", email: "E-mail", telefone: "Telefone", sms: "SMS", local: "Localização", contato: "Contato", pix: "Pix copia e cola", texto: "Texto" };

  const api = { interpretar, lerCamposWifi, linkSeguro, NOMES };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.CameraQr = api;
})(typeof window !== "undefined" ? window : globalThis);
