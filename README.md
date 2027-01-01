# PhotoCanva

PhotoCanva é uma aplicação web para transformar fotos em molduras no estilo Polaroid com informações técnicas da câmera. Ela lê metadados EXIF diretamente no navegador, permite ajustar a composição e exporta o resultado como PNG.

O processamento acontece localmente no dispositivo. Os arquivos selecionados não são enviados a um servidor.

## Como funciona

1. O usuário seleciona uma imagem da galeria ou arrasta o arquivo para o aplicativo.
2. O `exifr` lê os metadados EXIF do arquivo original.
3. O navegador decodifica a imagem. Quando necessário, HEIC/HEIF é convertido para JPEG.
4. O módulo de renderização monta a moldura em um elemento `<canvas>`.
5. O usuário pode alterar proporção, tema, acabamento e metadados.
6. O resultado é baixado como PNG ou compartilhado diretamente pelo dispositivo.

Por padrão, a composição inclui um fundo Story 9:16 (`1080 × 1920 px`) quando essa opção está ativada. A moldura também pode ser exportada sem esse fundo.

## Recursos

- Upload por clique ou arraste e solte.
- Suporte a JPG, HEIC/HEIF, PNG e WebP.
- Conversão de HEIC no navegador, com `heic2any` como alternativa para navegadores sem suporte nativo.
- Leitura de câmera, fabricante, distância focal equivalente, abertura, velocidade do obturador, ISO e data.
- Edição manual dos metadados extraídos.
- Proporções Original, 4:5, 1:1 e 5:4.
- Moldura clara ou escura.
- Vinheta opcional.
- Exibição opcional da data.
- Fundo preto ou branco configurável para compartilhamento no formato 9:16.
- Download em PNG.
- Compartilhamento direto pelo navegador quando a Web Share API é suportada.
- Interface responsiva para desktop e dispositivos móveis.

## Estrutura do projeto

```text
.
├── index.html          # Estrutura da landing page e do editor
├── css/
│   ├── tokens.css      # Variáveis visuais e cores
│   ├── layout.css      # Estrutura geral e componentes base
│   ├── landing.css     # Página inicial
│   ├── editor.css      # Área de prévia e controles
│   └── responsive.css  # Ajustes responsivos
└── js/
    ├── app.js          # Estado da aplicação e interação com a interface
    ├── exif.js         # Extração EXIF e decodificação de imagens
    ├── renderer.js     # Renderização da Polaroid no canvas
    └── utils.js        # Formatação e funções auxiliares
```

## Tecnologias

- HTML5
- CSS3
- JavaScript puro
- Canvas API
- [exifr](https://github.com/MikeKovarik/exifr) para leitura de EXIF
- [heic2any](https://github.com/alexcorvi/heic2any) para fallback de HEIC/HEIF
- Web Share API para compartilhamento direto em navegadores compatíveis

O projeto não usa framework frontend, gerenciador de pacotes ou processo de build.

## Executando localmente

Como a aplicação é composta por arquivos estáticos, pode ser aberta diretamente pelo navegador ou servida por qualquer servidor HTTP local.

Com Python:

```bash
python3 -m http.server 8000
```

Acesse:

```text
http://localhost:8000
```

Com Node.js e `npx`:

```bash
npx serve .
```

É recomendável usar um servidor HTTP em vez de abrir `index.html` via `file://`, pois isso garante comportamento mais consistente das APIs do navegador.

## Publicação

Por não possuir etapa de build, o diretório do projeto pode ser publicado diretamente em serviços estáticos, como GitHub Pages.

Disponível em: https://luisz19.github.io/ph-canva/

As dependências `exifr` e `heic2any` são carregadas via CDN em `index.html`. Portanto, uma conexão com a internet é necessária para o carregamento dessas bibliotecas na versão atual.

## Sobre os metadados EXIF

Os dados aparecem somente quando estão presentes no arquivo original.

Arquivos mais confiáveis para leitura de EXIF:

- Fotos feitas diretamente pela câmera ou pelo celular.
- Arquivos transferidos sem conversão, como AirDrop, cabo USB ou nuvem.

Evite usar:

- Capturas de tela.
- Imagens comprimidas pelo WhatsApp, Telegram, Instagram ou e-mail.
- Fotos reexportadas ou baixadas da internet.

Quando o EXIF não estiver disponível, o aplicativo informa a ausência dos metadados e permite preencher os campos manualmente. Os dados de GPS não são lidos pelo projeto.

## Privacidade

- Imagens e metadados são processados no dispositivo.
- Não há backend, banco de dados ou upload para servidor.
- A única atividade externa à carga da página ocorre nas requisições das bibliotecas CDN utilizadas pelo projeto.

## Compatibilidade

O formato HEIC/HEIF funciona melhor em navegadores que oferecem suporte nativo à decodificação. Nos navegadores sem suporte, o projeto tenta usar o conversor `heic2any`.

Os recursos disponíveis podem variar conforme o navegador e o sistema operacional. Por exemplo, o botão de compartilhamento aparece somente quando a Web Share API e o compartilhamento de arquivos são suportados.
