# Estrutura do repositório

A Câmera é um app web feito com HTML, CSS e JavaScript puro. Esse mesmo código vira o site, o app Android e os apps de desktop.
Cada plataforma tem a sua pasta, e o que é comum fica em `web/`. É o mesmo modelo da Calculadora e dos outros apps simples da ZinidTech.

```
camera/
├── web/                         Base de tudo: o site e o conteúdo dos apps
│   ├── index.html               visor, modos (Foto, Documento, QR code) e os painéis de foto, bordas, páginas e QR
│   ├── css/zt-apps.css          padrão visual dos apps ZinidTech (cores, fonte, componentes)
│   ├── css/style.css            o que é só da Câmera
│   ├── js/zt-comum.js           funções comuns dos apps (dados no aparelho, avisos)
│   ├── js/filtros.js            lista de filtros de foto (sem tela, testado)
│   ├── js/documento.js          acha as bordas da folha, endireita a perspectiva e realça o texto (sem tela, testado)
│   ├── js/pdf.js                monta o PDF com uma página por imagem, sem bibliotecas (sem tela, testado)
│   ├── js/qr.js                 entende o conteúdo do QR code: link, Wi-Fi, e-mail, telefone, Pix... (sem tela, testado)
│   ├── js/vendor/jsQR.js        leitor de QR code jsQR 1.4.0 (Apache-2.0), para quando o aparelho não tem leitor próprio
│   ├── js/app.js                câmera, captura, filtros, scanner, leitura de QR e salvar
│   ├── fontes/                  fonte Inter (vai junto, funciona sem internet) e a licença dela
│   ├── icone.svg                ícone da aba do navegador
│   └── politica-de-privacidade.html
├── android/                     App Android (projeto nativo do Capacitor)
│   └── app/src/main/java/com/rayandiniz/camera/GaleriaPlugin.java
│                                salva fotos na galeria e PDFs em Download (MediaStore)
├── desktop/                     Apps de desktop (Electron)
│   ├── electron/main.cjs        janela do app, comum a Linux e Windows (só a câmera é liberada)
│   ├── linux/icon.png           recurso só do Linux (AppImage e .deb)
│   └── windows/icon.ico         recurso só do Windows (instalador e portátil)
├── play-store/                  Textos, ícone, destaque e capturas da página da Play Store
├── design/icones/               Ícone da Câmera e o script que gera todos os tamanhos
├── tests/                       Testes de filtros, scanner, PDF e QR code (npm test)
├── docs/                        Esta documentação
├── .github/workflows/           Builds, APK de teste, AAB da loja e versões oficiais
├── capacitor.config.json        Configuração do app Android (lê a pasta web/)
├── netlify.toml                 Publica só a pasta web/ no site e define os cabeçalhos de segurança
└── package.json                 Comandos (npm run ...) e configuração do empacotamento do desktop
```

## Como cada plataforma usa a pasta web/

| Plataforma | Como funciona | Comando |
|---|---|---|
| Site | A Netlify publica `web/` (ver `netlify.toml`) quando o site for criado | automático a cada push na `main` |
| Android | O Capacitor copia `web/` para dentro do app | `npm run android:sync` e `npm run android:apk` |
| Linux | O Electron abre `web/index.html` numa janela | `npm run desktop` e `npm run desktop:linux` |
| Windows | O mesmo app do Electron, empacotado para Windows | `npm run desktop:windows` |

## Como os três modos funcionam

- **Foto:** o filtro escolhido aparece ao vivo no visor (filtro CSS no vídeo) e é aplicado de novo, com o mesmo texto, na foto salva.
  Depois de tirar, dá para trocar o filtro antes de salvar. Grade de terços, temporizador de 3 ou 10 segundos e lanterna, quando o aparelho tem.
- **Documento:** `documento.js` procura a maior área clara da imagem (a folha sobre a mesa) e marca os quatro cantos; você ajusta
  arrastando os cantos (ou com as setas do teclado). A folha é endireitada com uma homografia e realçada: Documento (fundo branco e texto
  preto, tirando sombra), Cinza, Cor ou Original. As páginas se juntam num PDF A4, uma por página.
- **QR code:** usa o leitor do próprio aparelho (`BarcodeDetector`) quando existe, e o jsQR quando não. O resultado mostra o tipo e
  as ações: abrir link (só `http` e `https`), copiar senha do Wi-Fi, ligar, escrever e-mail, copiar Pix.
- **Abrir imagem do aparelho:** no menu, serve os três modos (filtros numa foto antiga, escanear uma foto de documento, ler o QR de um print).

## Onde os arquivos vão parar

| Onde | Foto | PDF |
|---|---|---|
| Android | galeria, em `Pictures/Camera ZinidTech` | `Download/Camera ZinidTech` |
| Linux e Windows | o app pergunta onde salvar | o app pergunta onde salvar |
| Site | pasta de downloads do navegador | pasta de downloads do navegador |

O app só guarda no aparelho as preferências (`localStorage`, chave `zt-camera`): modo, filtro, grade, temporizador e qual câmera.

## Decisões

- **Sem framework nem etapa de build no site.** HTML, CSS e JS puros abrem em qualquer lugar e não precisam de compilação.
- **Uma pasta `web/` para todos.** O Capacitor e o Electron leem a mesma pasta, então uma mudança no site chega aos apps sem cópia manual.
- **Contas separadas da tela.** `filtros.js`, `documento.js`, `pdf.js` e `qr.js` não mexem na página, por isso dá para testar no Node (`npm test`).
- **PDF sem biblioteca.** As páginas já saem em JPEG; o PDF só embrulha cada JPEG numa página, o que mantém o app pequeno.
- **Um plugin nativo pequeno no Android.** O WebView do Android não baixa arquivos sozinho; o `GaleriaPlugin` grava a foto ou o PDF
  pelo MediaStore e só aceita JPEG, PNG ou PDF com nome simples.
- **Scripts clássicos, sem módulos.** Os apps abrem a página como arquivo local, e módulos JavaScript não carregam assim em todos os ambientes.
- **Padrão visual dentro do app.** `zt-apps.css`, `zt-comum.js` e a fonte são cópias do padrão comum dos apps ZinidTech.
- **Nomes fixos nos instaláveis.** Cada versão oficial usa os mesmos nomes de arquivo (`Camera-...`, sem acento), então o link de
  "baixar a última versão" no README nunca muda.

## Antes deste app

Este repositório guardava a API de viabilidade da Elo Fiber (`viabilidade-elofiber-api`). O código dela continua igual, arquivo por arquivo,
na pasta `viabilidade-elofiber-api/` do repositório `elo-internet`, e o histórico de commits antigos continua aqui no Git.

Veja também `SEGURANCA.md`, `VERSOES.md` e `PLAY-STORE.md`.
