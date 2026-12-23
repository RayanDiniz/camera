<p align="center">
  <img src="design/icones/camera-1024.png" alt="Ícone da Câmera" width="128">
</p>

<h1 align="center">Câmera</h1>

<p align="center">
  Fotos com filtros, scanner de documentos e leitor de QR code, da <b>ZinidTech</b>.<br>
  Funciona no navegador, no Android, no Linux e no Windows, sem anúncios e sem coletar dados.
</p>

<p align="center">
  <a href="https://github.com/RayanDiniz/camera/releases/download/teste-atual/Camera-Android-teste.apk"><img src="https://img.shields.io/badge/Android-baixar%20APK-101114?style=flat-square&logo=android&logoColor=3DDC84" alt="Android"></a>
  <a href="https://github.com/RayanDiniz/camera/releases/latest/download/Camera-Windows-Instalador.exe"><img src="https://img.shields.io/badge/Windows-baixar-101114?style=flat-square&logo=windows&logoColor=white" alt="Windows"></a>
  <a href="https://github.com/RayanDiniz/camera/releases/latest/download/Camera-Linux.AppImage"><img src="https://img.shields.io/badge/Linux-baixar-101114?style=flat-square&logo=linux&logoColor=white" alt="Linux"></a>
</p>

<p align="center">
  <img src="play-store/captura-1-foto.png" alt="Câmera com filtro Vívido e grade ligada" width="260">
</p>

## Baixar

A versão mais nova de cada plataforma está em **[Releases → Latest](https://github.com/RayanDiniz/camera/releases/latest)**,
e as versões antigas continuam na **[lista de versões](https://github.com/RayanDiniz/camera/releases)**.

| Plataforma | Download |
|---|---|
| 🌐 Web | quando o site for criado na Netlify (o navegador só libera a câmera em páginas `https`) |
| 🤖 Android | [APK de teste mais novo](https://github.com/RayanDiniz/camera/releases/download/teste-atual/Camera-Android-teste.apk) |
| 🪟 Windows | [Instalador](https://github.com/RayanDiniz/camera/releases/latest/download/Camera-Windows-Instalador.exe) · [Portátil, sem instalar](https://github.com/RayanDiniz/camera/releases/latest/download/Camera-Windows-Portatil.exe) |
| 🐧 Linux | [AppImage](https://github.com/RayanDiniz/camera/releases/latest/download/Camera-Linux.AppImage) · [.deb (Debian, Ubuntu, Mint)](https://github.com/RayanDiniz/camera/releases/latest/download/Camera-Linux.deb) |

O APK do Android é sempre o teste mais novo da `main` (atualizado a cada mudança, sem precisar lançar versão).
Os instaláveis de Windows e Linux saem na versão oficial mais nova; veja [docs/VERSOES.md](docs/VERSOES.md).

No Android, permita instalar apps desta fonte quando o celular pedir. No Windows, se aparecer o aviso do SmartScreen,
clique em **Mais informações** e depois em **Executar assim mesmo**.

## Recursos

- **Foto:** 10 filtros vistos ao vivo e trocáveis depois de tirar, grade, temporizador de 3 ou 10 segundos e lanterna; a foto vai para a galeria.
- **Documento:** acha as bordas da folha sozinho, deixa ajustar os cantos, endireita e realça (Documento, Cinza, Cor ou Original); várias páginas viram um PDF.
- **QR code:** lê pela câmera ou de uma imagem; abre links (só `https` e `http`), copia senha de Wi-Fi, liga, escreve e-mail e copia Pix.
- Abre imagens do aparelho nos três modos: filtros numa foto antiga, escanear uma foto de documento, ler o QR de um print.
- Fotos vão para `Pictures/Camera ZinidTech` e PDFs para `Download/Camera ZinidTech` no Android; no computador, para onde você escolher.
- Funciona sem internet. Sem anúncios, sem conta e sem coleta de dados ([política de privacidade](web/politica-de-privacidade.html)).

## Estrutura

```
web/            o app em HTML, CSS e JavaScript: o site e a base de todas as plataformas
android/        app Android (Capacitor), com o plugin que salva na galeria
desktop/        apps de desktop (Electron): electron/ comum, linux/ e windows/ com os recursos de cada um
play-store/     textos e imagens da página da Play Store
design/icones/  ícone da Câmera e o gerador de todos os tamanhos
tests/          testes de filtros, scanner, PDF e QR code
docs/           documentação
```

Detalhes em [docs/ESTRUTURA.md](docs/ESTRUTURA.md).

## Desenvolvimento

Precisa do Node 24. O Android pede também o JDK 21 e o Android SDK.

```bash
npm install
npm test                 # testes de filtros, scanner, PDF e QR code
npm run desktop          # abre o app de desktop
npm run desktop:linux    # gera AppImage e .deb em dist/
npm run desktop:windows  # gera o instalador e o portátil em dist/
npm run android:apk      # gera o APK de debug
```

Para testar no navegador sem o site, sirva a pasta `web/` num endereço local (por exemplo `npx serve web`): o navegador só libera a câmera em `https` ou em `localhost`.

## Documentação

- [Estrutura e decisões](docs/ESTRUTURA.md)
- [Análise de segurança](docs/SEGURANCA.md)
- [Versões oficiais e downloads](docs/VERSOES.md)
- [Publicar na Play Store](docs/PLAY-STORE.md)
- [Ícone e estilo](design/icones/ESTILO.md)

## Ajude o projeto

Para apoiar o trabalho, você pode enviar um Pix pelo link https://livepix.gg/rayandiniz
