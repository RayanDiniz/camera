# Análise de segurança

Revisão feita em 20/12/2026, na criação do app. A Câmera não tem conta, servidor nem internet: as imagens são processadas
só no aparelho. Mesmo assim, ela mexe com câmera, arquivos e conteúdo de QR codes de terceiros, então cada ponto abaixo foi pensado.

## Como o app se protege

| Ponto | Como ficou |
|---|---|
| Política de segurança de conteúdo (CSP) | Na página e nos cabeçalhos do site: só scripts, estilos e fontes do próprio app, sem nenhuma conexão (`connect-src 'none'`), sem ser aberto dentro de outro site. Imagens só do app, `data:` e `blob:` (as prévias). |
| Permissão de câmera no site | `Permissions-Policy: camera=(self)`: só a própria página pode pedir a câmera; microfone, localização e pagamento continuam bloqueados. |
| Permissão de câmera no desktop | O Electron libera só vídeo (sem microfone) e só para a página do próprio app (`file://`). Localização, notificações, microfone e o resto são negados. Testado. |
| Permissão no Android | Câmera, e armazenamento só até o Android 9 (`maxSdkVersion="28"`). Sem microfone, localização ou leitura das fotos já salvas. |
| QR codes de terceiros | Um QR pode trazer qualquer coisa. Só links `http` e `https` ganham o botão **Abrir link**, sempre com o site em destaque antes de abrir; `javascript:`, `data:`, `file:` e links com usuário escondido (`https://banco.com@golpe.com`) viram texto comum. Link sem `https` mostra um aviso. Nada é aberto sozinho. Testado em `tests/qr.test.cjs`. |
| Pix em QR code | O app só copia o código e lembra de conferir valor e destinatário no app do banco. Ele nunca paga nada. |
| Texto na tela | O conteúdo do QR e os nomes entram na página como texto (`textContent`), nunca como HTML. |
| Plugin nativo de salvar (Android) | Aceita só JPEG, PNG ou PDF, com nome de até 80 letras, números, espaço, `_`, `.` ou `-`, e tamanho máximo de 60 MB. Grava só nas pastas `Pictures/Camera ZinidTech` e `Download/Camera ZinidTech` e não lê nada do aparelho. |
| PDF | O título do PDF passa por um filtro de caracteres, para não quebrar a estrutura do arquivo. Testado em `tests/pdf.test.cjs`. |
| Leitor de QR de terceiros | jsQR 1.4.0 (licença Apache-2.0), copiado do pacote oficial do npm para `web/js/vendor/`, com a licença ao lado. Não usa `eval` nem rede. SHA-256: `bc40c8a15196236b2314db0856f72ca0b49980cd5413b8c852a7349f5fee0859`. |
| App de desktop (Electron) | `contextIsolation`, `sandbox` e `nodeIntegration: false` explícitos; a janela não navega nem abre outras janelas (link `https` abre no navegador do sistema). |
| Pacotes dentro do app de desktop | Todos os pacotes são só de desenvolvimento; o app empacotado leva apenas `web/` e `desktop/electron/`. |
| Chave do APK de teste | Nenhuma chave fica no repositório. O APK de teste usa a chave de debug da máquina de build, e a versão de loja usa só a chave de envio guardada nos secrets. |
| Workflows do GitHub | Permissão só de leitura por padrão; escrita só onde cria releases. O número da versão é conferido antes de usar. |

## O que continua igual, e por quê

- **Permissão de internet no Android.** Vem do modelo do Capacitor. O app não faz nenhuma conexão, e a CSP (`connect-src 'none'`) bloqueia qualquer uma.
- **Alertas do Dependabot em ferramentas de build.** Ficam em pacotes do electron-builder e do Capacitor CLI, que não vão dentro de nenhum app. Os pacotes que vão para produção têm 0 alertas (`npm audit --omit=dev`).
- **Executável do Windows sem assinatura de código.** O Windows mostra o aviso do SmartScreen. Para tirar o aviso é preciso um certificado de assinatura de código, que é pago.
- **APK de teste não atualiza por cima do anterior.** Cada APK de teste sai com outra assinatura; para trocar de um teste para outro, desinstale antes.
  As versões oficiais assinadas com a chave de envio atualizam normalmente.

## Código antigo deste repositório

Antes deste app, o repositório guardava a API de viabilidade da Elo Fiber. Na troca, conferimos que nenhum arquivo atual nem commit
antigo traz chave privada, conta de serviço do Google ou chave de API. O código antigo está guardado no repositório `elo-internet`.

## Chave da Play Store

A chave de envio nunca fica no repositório. Ela entra só pelos secrets do GitHub, é montada num arquivo temporário durante o build e apagada no fim.
O build das PRs testa a assinatura com uma chave descartável criada na hora.
