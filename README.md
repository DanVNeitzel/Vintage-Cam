<p align="center">
  <img src="./icon-192.png" width="88" alt="Ícone do Vintage Cam">
</p>

<h1 align="center">Vintage Cam</h1>

<p align="center">
  <strong>26 câmeras vintage no seu navegador</strong><br>
  Escolha um estilo, veja o efeito no visor e fotografe mesmo sem internet.
</p>

O **Vintage Cam** é um aplicativo de fotografia instalável (PWA) feito com HTML, CSS e JavaScript. A captura e a edição acontecem no próprio dispositivo. O projeto roda em hospedagem estática, sem backend, banco de dados ou etapa de compilação.

| <img src="./images/1.webp" height="84" alt="Câmera instantânea creme"> | <img src="./images/2.webp" height="84" alt="Câmera compacta preta e dourada"> | <img src="./images/3.webp" height="84" alt="Câmera analógica turquesa"> |
| :---: | :---: | :---: |
| **Fotomatik SQ6** | **Kodaq Ektar H-35** | **Lomofaria Diana F+** |
| Tons pastel e contraste suave | Grão marcado e luz dourada | Cores vibrantes e foco suave |

<p align="center">
  <img src="./images/demo.jpg" width="340" alt="Foto de demonstração do Vintage Cam com um Fusca laranja estacionado em frente a uma casa com flores cor-de-rosa">
  <br>
  <em>Foto de demonstração sem preset</em>
</p>

**Quer comparar os efeitos sem liberar a câmera?** Abra **Configurações → Foto de demonstração**. Deslize pela lista de presets e toque em **Sem preset** para voltar à imagem original.

## Como fotografar

1. Escolha um modelo na aba **Câmeras** e permita o acesso à câmera do aparelho. O botão laranja reabre o último modelo usado.
2. Toque no nome do modelo para trocar de preset sem sair do visor. Use a primeira fileira de controles para ajustar a imagem.
3. Escolha a proporção, alterne entre a câmera frontal e a traseira e configure o flash ou o temporizador.
4. Toque no disparador para salvar na **Galeria**. Abra a foto e escolha **Baixar** para guardar o JPEG fora do aplicativo.

Para trabalhar com uma imagem existente, escolha **Importar foto**. No editor, **Salvar cópia** preserva o arquivo original.

## Recursos

| Recurso | O que você pode fazer |
| --- | --- |
| Coleção | Escolher entre 26 presets e marcar favoritos com o coração |
| Visor | Acompanhar os ajustes em tempo real e escolher outra lente disponível |
| Tons e textura | Regular exposição, brilho, contraste, grão, vinheta e desfoque |
| Efeitos de filme | Combinar cinco padrões de vazamento de luz e cinco de poeira |
| Enquadramento | Alternar entre 9:16, 3:4, 1:1, 4:3, 16:9 e proporção original |
| Moldura Polaroid | Adicionar uma legenda e ajustar fonte, cor, tamanho e posição |
| Galeria | Ordenar por data, alternar entre duas e três colunas, selecionar e excluir várias fotos |
| Exportação | Baixar em JPEG ou compartilhar quando o navegador oferecer essa opção |

**Atalhos no visor** — Mantenha pressionado o controle de luz, poeira ou moldura para desativar o efeito. Toque na seta circular para restaurar os ajustes do preset.

## Executar localmente

Na pasta que contém o arquivo [index.html](./index.html), inicie um servidor estático. Se tiver Python 3 instalado, execute o comando abaixo.

```bash
python -m http.server 8000
```

No Windows, também é possível usar `py -m http.server 8000`. Abra [http://localhost:8000/](http://localhost:8000/) no mesmo computador.

> [!IMPORTANT]
> Para testar no celular, publique o app em **HTTPS**. Abrir o HTML diretamente pelo gerenciador de arquivos ou acessar o IP do computador por HTTP pode impedir o acesso à câmera e o funcionamento offline.

## Publicar na sua hospedagem

1. Copie os arquivos do projeto para a raiz do site ou para uma subpasta, como `public_html/vintagecam/`.
2. Mantenha `index.html`, `sw.js`, `sw-assets.js` e `manifest.webmanifest` no mesmo nível. Preserve os nomes e a estrutura das pastas `images/` e `fonts/`.
3. Abra o endereço HTTPS da pasta em uma aba do navegador. Em **Configurações**, procure a mensagem **Pronto para usar offline neste navegador**.

### Instalar e usar offline

Ao abrir o Vintage Cam no navegador do celular, use o convite de instalação no topo da tela. Se dispensá-lo, a opção continua disponível em **Configurações → Instalar Vintage Cam**.

- **Android** — No menu do Chrome, escolha **Adicionar à tela inicial** ou **Instalar aplicativo**.
- **iPhone e iPad** — No Safari, toque em **Compartilhar → Adicionar à Tela de Início**.

Abra o app pelo ícone com internet na primeira vez. Depois que o cache estiver pronto, feche o app, ative o modo avião e abra-o novamente. A foto de demonstração também fica disponível offline.

## Privacidade e armazenamento

O Vintage Cam processa as fotos localmente. O aplicativo não envia imagens a um servidor e não solicita acesso ao microfone.

- **Cache Storage** guarda os arquivos do aplicativo e, em um cache separado, as fotos e suas miniaturas.
- **localStorage** guarda preferências, favoritos e o último modelo usado.
- A galeria é local ao navegador e ao endereço de instalação. Não há sincronização automática entre aparelhos.

> [!WARNING]
> Limpar os dados do site ou liberar espaço de armazenamento pode apagar a galeria. Use **Baixar** para manter uma cópia das fotos importantes.

## Personalizar os presets

O arquivo [presets.js](./presets.js) reúne os nomes, anos, descrições e parâmetros de cada modelo. Os perfis são interpretações digitais de estilos fotográficos. Os valores abaixo correspondem aos controles visíveis na referência da **Fotomatik SQ6**.

| Grão | Exposição | Brilho | Contraste | Vinheta | Luz | Desfoque | Poeira |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 18% | 0 EV | +12 | 80% | 35% | 50% · Base | 0% | 0% |

Para comparar uma alteração, abra a mesma foto de demonstração antes e depois de editar o perfil. Preserve o ID numérico de cada preset ao ajustar os valores ou mudar a ordem. Os favoritos e as fotos salvas usam esse ID, e o nome da miniatura corresponde ao ID mais um.

### Arquivos principais

| Arquivo | Responsabilidade |
| --- | --- |
| [index.html](./index.html) e [style.css](./style.css) | Estrutura e layout responsivo |
| [app.js](./app.js) | Interface, captura, edição e galeria |
| [devices.js](./devices.js) | Acesso à câmera e seleção de lentes |
| [presets.js](./presets.js) | Catálogo e ajustes de cada modelo |
| [render.js](./render.js) | Processamento no Canvas, efeitos, moldura e exportação JPEG |
| [photo.js](./photo.js) e [photo-worker.js](./photo-worker.js) | Processamento de fotos e prévias em segundo plano |
| [icons.js](./icons.js) | Ícones dos controles |
| [manifest.webmanifest](./manifest.webmanifest) | Nome, ícones e modo de exibição do aplicativo instalado |
| [sw.js](./sw.js) | Service worker e atualização do cache offline |
| [sw-assets.js](./sw-assets.js) | Lista e versão geradas para o cache offline |
| [images/](./images/) e [fonts/](./fonts/) | Miniaturas, imagem de demonstração, fontes locais e suas licenças |

Após editar os arquivos do app, execute `node scripts/update-cache.mjs` com Node.js 22 ou mais recente para atualizar a lista e a versão do cache conforme o conteúdo dos arquivos. Execute `node scripts/update-cache.mjs --check` para conferir se a publicação está pronta. Adicione novos arquivos essenciais à lista `core` do script. Publique `sw-assets.js` junto com os demais arquivos. Se faltar um recurso no servidor durante a atualização, o navegador mantém a versão offline anterior e as fotos da galeria.

O app verifica atualizações ao abrir, ao voltar para a tela, ao reconectar e a cada minuto enquanto está visível. Quando os arquivos da nova versão estiverem prontos, aparece **Nova versão disponível**. Toque em **Atualizar agora** para recarregar o app. Quem estiver usando uma versão anterior a esse aviso precisa reabrir o app para receber o novo fluxo.

## Limites da câmera

- Esta versão captura somente fotos. O visor usa o fluxo de vídeo da câmera para gerar o JPEG.
- A seleção automática compara a resolução das lentes que o navegador identifica como pertencentes ao mesmo lado do aparelho. Em caso de empate, mantém a lente padrão. A engrenagem do visor permite conferir a resolução e escolher outra lente.
- A câmera frontal salva a imagem espelhada, como aparece no visor. Quando o LED está indisponível, o flash usa a tela.
- O visor adapta a resolução e a frequência da prévia à velocidade do aparelho. No editor, a prévia usa resolução reduzida enquanto você move um controle e volta à resolução normal ao soltar. A resolução do JPEG é calculada separadamente.
- O app gera o JPEG e a miniatura em segundo plano nos navegadores compatíveis. Enquanto salva a foto, mantém o visor com filtro em movimento em resolução reduzida e mostra **Processando foto…**.
- A área fotográfica é limitada a 4.096 pixels no maior lado e a 12 MP sem moldura ou 9,5 MP com moldura. A resolução final também depende da câmera e do recorte escolhido.
