# Casca

![Verificar site](https://github.com/Gabrielmachado01gg/casca/actions/workflows/verificar.yml/badge.svg)
![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-green)

Página de produto de uma garrafa térmica fictícia em três camadas. A garrafa é desenhada em canvas e se abre conforme o scroll. Projeto de demonstração para praticar animação ligada à rolagem.

**Ver online:** https://gabrielmachado01gg.github.io/casca/

## O que tem de interessante

- **Produto desenhado por código:** a silhueta, o brilho de cilindro e a câmara de vácuo (com textura de pontos) são gerados em canvas 2D, sem imagens.
- **Cena ligada ao scroll:** o GSAP ScrollTrigger entrega o progresso (0 a 1) e a função `drawFlask` separa as camadas, destaca a ativa e troca o painel de texto.
- **Configurador:** cor e tamanho mudam a garrafa em tempo real, e a sacola de demonstração conta os itens. Nada é cobrado ou enviado.
- **Sem animação quando o usuário prefere:** com `prefers-reduced-motion`, a cena vira uma lista simples com a garrafa já aberta.

## Como rodar

Abra `index.html` no navegador ou sirva a pasta com `python -m http.server 8000`.

Verificação de links e textos alternativos: `python scripts/verificar_site.py`.

## Tecnologias

HTML, CSS e JavaScript puros, canvas 2D, GSAP 3.12.5 (ScrollTrigger) por CDN.

## Autor

Gabriel Wiedenhoft. Licença [MIT](LICENSE).
