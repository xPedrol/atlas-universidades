# Atlas das Universidades Públicas do Brasil

Mapa interativo em relevo com as 116 universidades públicas do Brasil. A rolagem percorre todas elas, de norte a sul do país, e cada uma abre com os números do censo e o campus em 3D.

**No ar:** https://xpedrol.github.io/atlas-universidades/

## Rodar no computador

```
npx -y http-server . -p 4180 -c-1
```

É um site estático, sem etapa de compilação. Abrir o `index.html` direto do disco não funciona, porque o navegador bloqueia os módulos.

## Pastas

- `js/`, `css/`: o site
- `data/`: números das universidades, nomes do mapa e um arquivo por campus
- `relevo/`: blocos de relevo do mapa
- `fotos/`: fotos com licença livre
- `tools/`: scripts que geraram os dados

## Fontes e licenças

- Números: Censo da Educação Superior 2025, INEP (só graduação)
- Mapa e plantas dos campi: © colaboradores do OpenStreetMap, [ODbL](https://www.openstreetmap.org/copyright), via OpenFreeMap e OpenMapTiles
- Contornos de prédios por satélite: [Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), Microsoft, ODbL
- Os arquivos de `data/campus/` derivam dessas duas bases e seguem a ODbL
- Relevo: Terrain Tiles, da Mapzen, hospedado pela AWS
- Limites dos estados: IBGE. Anos de fundação e posições: Wikidata
- Fotos: Wikimedia Commons, com autor e licença ao lado de cada imagem no site
- Bibliotecas: three.js, GSAP e Lenis

Alturas de prédios sem registro, janelas e árvores são aproximadas. Projeto independente, sem vínculo com o MEC ou com as universidades.
