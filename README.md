# PerfectPizzaria2027 — PDV + site do cliente num repositório só

Sistema unificado da Perfect Pizzaria: o site do cliente e o PDV vivem no mesmo
repositório e conversam pelo Firebase. Não há mais o passo "Publicar no Selo10"
via GitHub — o PDV salva o cardápio no Firebase e o site atualiza sozinho.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | Site do cliente (baseado no Selo10), com botão **Admin** no topo |
| `pdv.html` | PDV (baseado no PDV Pro MPT-II), com botão **Ver site** no topo |
| `cardapio.json` | Cardápio padrão inicial (usado só se o Firebase estiver vazio) |
| `config.json` | Config padrão inicial (taxas, WhatsApp, Pix, promoção, cupom) |
| `imagens/` | Fotos do cardápio (4 pizzas + 12 bebidas) |

## Firebase (projeto `pizza-perfect-de5ba`, caminhos novos e isolados)

| Caminho | Conteúdo |
|---|---|
| `perfectpizzaria2027/cardapio` | Cardápio do site (mesmo formato do antigo `cardapio.json`) |
| `perfectpizzaria2027/config` | Taxas de entrega, WhatsApp, Pix, promoção, cupom, bordas inativas |
| `perfectpizzaria2027/pedidos` | Pedidos dos clientes (o PDV escuta aqui) |

Os caminhos antigos (`pedidos`, `camisa11/...`) não são tocados: o PDV e o
Selo10 atuais continuam funcionando normalmente enquanto este sistema não entra.

## Como funciona

- **Cliente pede:** `index.html` envia o pedido ao Firebase
  (`perfectpizzaria2027/pedidos`) e ao WhatsApp, como o Selo10 fazia. O link
  do pedido (`?pedido=`) agora aponta para `pdv.html`.
- **PDV recebe:** `pdv.html` escuta `perfectpizzaria2027/pedidos` e cria a
  comanda + imprime na MPT-II, como o PDV atual.
- **Admin muda o cardápio:** ao salvar qualquer coisa no Config do PDV, o
  sistema grava cardápio/config no Firebase sozinho (com debounce de ~1,5 s
  e só quando algo mudou). O botão **Salvar no site** força a gravação na hora.
- **Site atualiza ao vivo:** `index.html` escuta o Firebase e redesenha o menu,
  as bordas e as taxas sem recarregar e sem mexer no carrinho. Se o Firebase
  estiver vazio (primeira vez), valem `cardapio.json`/`config.json` do
  repositório, e a verificação de 60 s continua como reserva.
- **Senha do admin:** o botão **Admin** do site pede a senha do PDV (a mesma
  de sempre). A senha é comparada por hash SHA-256 com a que está guardada
  no PDV (`config.senha`); trocar a senha no PDV (Config → Segurança) já vale
  no botão Admin, porque os dois usam o mesmo armazenamento do navegador.
  Se o PDV nunca foi aberto neste aparelho, vale a senha padrão do PDV.
- **Dados separados:** o PDV unificado usa chaves próprias no navegador
  (prefixo `pp2027_`), então pode ficar aberto no mesmo aparelho que o PDV
  atual sem misturar comandas, financeiro e configurações.
- **Fotos:** a foto enviada no PDV é redimensionada (480 px, JPEG) e vai junto
  com o item no Firebase — não precisa mais de token do GitHub. A página
  `admin.html` do Selo10 (token) não existe mais aqui.

## Publicar

1. Criar o repositório `brendoteco/PerfectPizzaria2027` (ou subir estes arquivos
   no repositório já criado) e ativar o GitHub Pages (branch `main`, pasta `/`).
2. O site fica em `https://brendoteco.github.io/PerfectPizzaria2027/` e o PDV
   em `https://brendoteco.github.io/PerfectPizzaria2027/pdv.html`.

## Testar

1. Abrir o site, fazer um pedido de teste e confirmar que ele chega no PDV
   (`pdv.html`) e no WhatsApp.
2. No PDV, mudar um preço em Config → Cardápio e salvar: o site (já aberto)
   mostra o preço novo em segundos, sem recarregar e sem perder o carrinho.
3. Desativar uma pizza/bebida/borda no PDV: ela some do site sozinha.
4. No site, tocar em **Admin**, digitar a senha do PDV e confirmar que o PDV abre.
5. No PDV, tocar em **Ver site** e confirmar que volta ao site.

## O que NÃO foi unificado (limites conhecidos)

- **Sync PDV ↔ PDV ao vivo entre dois aparelhos:** o PDV só busca o cardápio
  do Firebase ao abrir, como o PDV atual já fazia com o `cardapio.json`. Dois
  PDVs abertos ao mesmo tempo não se sincronizam entre si em tempo real
  (comandas e financeiro continuam locais de cada aparelho).
- **Funções do GitHub (`ghGetArquivo`, `ghPutArquivo`, `ghListarPasta`) e o
  leitor de token:** ficaram no código como código morto, sem uso. Podem ser
  apagados numa limpeza futura.
- **IDs internos do PDV vs. ids do site:** continuam diferentes; a ligação é
  por nome, como já era no sistema atual.
- **Fotos enviadas ficam grandes no Firebase:** cada foto vira um data URL
  dentro do item do cardápio (o mesmo padrão do CAMISA11). Com muitas fotos,
  o nó `cardapio` cresce — funciona, mas vale preferir as fotos da pasta
  `imagens/` quando possível.
