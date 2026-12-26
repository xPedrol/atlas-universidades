# Atlas das Universidades Públicas: roteiro

**Conceito em uma frase:** uma viagem de norte a sul do país sobre um mapa em relevo do Brasil, passando pelas 116 universidades públicas.

**Objetivo da página:** fazer a pessoa descobrir e entender as universidades públicas do país.
**Ação principal:** abrir uma universidade, pela busca, pelo mapa ou pela viagem.

**Referência visual:** [estudo/abertura.png](estudo/abertura.png) e [estudo/parada.png](estudo/parada.png). O relevo dos estudos é real, não ilustração. Eles mostram 95 pontos de teste; o site tem os 116.

## O mundo do tema

Carta topográfica: relevo sombreado, curvas de nível, linhas de costa paralelas, nomes de água em itálico, luz vinda do noroeste (convenção da cartografia). Tudo o que se mexe na página é algo que existe num mapa: a rota que avança, a curva de nível que se abre, a luz que muda, a câmera que sobrevoa.

**Fio condutor:** a rota vermelha. Ela nasce no Oiapoque, passa por todos os estados e termina no Chuí. O site inteiro é uma cena contínua, sem cortes.

## Identidade

| Nome | Hex | Papel |
|---|---|---|
| Papel | `#FDFBF7` | fundo, painéis, neblina no horizonte |
| Baixada | `#FDF9F1` | relevo até 300 m |
| Planalto | `#F2E4CF` | relevo de 300 a 1.000 m |
| Serra | `#DAC09F` | relevo acima de 1.000 m |
| Mar | `#F4F8F6` | oceano, quase branco |
| Tinta | `#43352A` | textos e pontos federais |
| Pitanga | `#BF4152` | rota, universidade ativa, botão principal. Só isso. |
| Mata | `#6E8F72` | pontos estaduais |
| Rio | `#6F9AA8` | pontos municipais e nomes de água |

- **Tipografia, pela lógica das cartas impressas** (todas gratuitas):
  - **Marcellus**, romana de inscrição: títulos, siglas e regiões em maiúsculas espaçadas, como nomes de lugar num mapa. Nomes completos em caixa normal, porque nome longo em maiúsculas cansa.
  - **Libre Caslon itálica**: só para água (oceano, rios), convenção da cartografia.
  - **Commissioner**, sem serifa: textos, busca, números e siglas pequenas sobre o relevo, onde a leitura vem primeiro.
- **Tamanhos generosos** (tela de 1920 px): título 118 px, sigla da universidade 176 px, nome completo 38 px, textos 25 a 30 px, siglas no mapa 21 px. Nada abaixo de 18 px no computador e de 16 px no celular.
- **Contra o genérico:** creme com serifa e terracota é o visual mais repetido hoje. Aqui a serifa é de inscrição e vem do mapa, o acento é pitanga e o mar traz um respiro frio.
- **Tom dos textos:** informativo e direto, com curiosidade. Sem adjetivo de propaganda.
- **Tipos de ponto:** federal é círculo, estadual é quadrado, municipal é losango. A forma muda junto com a cor, para quem não distingue cores.

## Linguagem de movimento

- **Câmera:** curva longa e macia (`power2.inOut`), nunca para de repente.
- **Textos:** saem e entram por trás de uma máscara, em 0,7 s (`expo.out`).
- **Técnicas:** rota desenhada pela rolagem; câmera contínua; curvas de nível que se abrem como onda em volta do ponto ativo; números que contam uma vez; luz que vai da manhã no Norte ao fim de tarde no Sul.
- **O que nunca se move:** a busca, os dados que a pessoa está lendo e os botões.

## Tecnologia visual

Mapa 3D em tempo real (three.js) com altitude real. Maquetes 3D das principais. Fotos nas demais. Interface em HTML comum, por cima.

## Momentos-assinatura

1. **O mergulho.** Ao abrir uma universidade, a câmera desce até o ponto, as curvas de nível se abrem e viram o terreno onde a maquete ou a foto aparece.
2. **A rota completa.** No Chuí, a câmera sobe e mostra a linha inteira atravessando o Brasil.

**Som:** nenhum.

---

## Cenas

### 1. Carregamento
**Função:** esconder a espera. As curvas de nível se desenham de fora para dentro até formar o Brasil, no ritmo do carregamento real. O relevo sobe do plano e vira a abertura.

### 2. Abertura
**Função:** dizer o que é e oferecer dois caminhos: buscar ou viajar.
**Rolagem:** o título sai para a direita, a câmera desce para o Norte.

```
+--------------------------------------------------------------+
| Atlas das Universidades Públicas                             |
|        ____                                                  |
|     __/ ·  \____                                             |
|    /  ·   ·   · \__        (mapa em relevo, tela inteira,    |
|    \__   ·  · ·  · \        visto de cima na diagonal)       |
|       \  · ··  · __/                                         |
|        \ ··· __/              UNIVERSIDADES DO BRASIL        |
|        / · _/                 As 116 públicas, de norte a sul|
|        \__/                   [ Busque por nome, sigla...  ] |
+--------------------------------------------------------------+
```

### 3. O tamanho disso
**Função:** dar a escala antes da viagem.
**Rolagem:** a câmera fica quase a pino, os 116 pontos acendem do litoral para o interior e três números contam: universidades, estudantes e professores. São totais somados do censo, com o ano ao lado.

```
+--------------------------------------------------------------+
|  116                         · ·                             |
|  universidades             ·  ·  · ·                         |
|                           · ·   · ·· ·                       |
|  0.000.000                 ·  · · ·· ·                       |
|  estudantes                  · ··· ·                         |
|                               ···                            |
|  000.000 professores          ··                             |
+--------------------------------------------------------------+
```

### 4. A viagem (o centro do site)
**Função:** apresentar as 116.
**Rolagem:** a rota avança e a câmera acompanha, universidade por universidade.

**Escala (pedida na aprovação do roteiro):** só a abertura, os números e a chegada mostram o Brasil inteiro. Durante a viagem a câmera fica perto, na escala da cidade: dá para ver rios, serras, estradas e municípios vizinhos. Entre duas universidades distantes ela sobe só o necessário para o voo e desce de novo.

Ordem: AP, PA, RR, AM, AC, RO, MT, MS, GO, DF, TO, MA, PI, CE, RN, PB, PE, AL, SE, BA, MG, ES, RJ, SP, PR, SC, RS. A ordem dentro de cada estado foi otimizada para a linha cruzar menos.

- **Parada longa (12 universidades):** a câmera se aproxima, o prédio-símbolo sobe do relevo e a sigla aparece gigante, com o nome completo e o botão "Abrir a universidade".
- **Passagem (as outras 104):** o ponto acende, a sigla e a cidade aparecem, e a rota segue. Clicar abre a tela dela na hora.
- **Tamanho:** 68 telas de rolagem. O plano era 50; na escala maior, menos que isso deixava os voos rápidos demais.

Para ninguém ficar preso no meio:
- **Índice de regiões** no canto, que mostra onde você está e pula para qualquer estado.
- **"Viajar sozinho":** a viagem roda como um filme; qualquer toque pausa.
- **Memória:** ao fechar uma universidade, você volta exatamente ao ponto da rota.

```
+--------------------------------------------------------------+
| Atlas...                            [ Busque uma universidade]|
|      ·UFG   ·UnB                                             |
|   ___/\___ ·UFMG  /\/\                                       |
|  /\/\  /\  \___●____/\__                                     |
|  \/\/\/  \/\/   ))) \__/                                     |
|                                U E R J                       |
|  SUDESTE                       Universidade do Estado do RJ  |
|  Rio de Janeiro                [ Abrir a universidade ]      |
|  ========---                                    [> Viajar]   |
+--------------------------------------------------------------+
```

### 5. Tela da universidade
**Função:** informar. É aqui que a pessoa fica mais tempo.
**Entrada:** o mergulho. **Saída:** Esc, botão fechar ou voltar do navegador.

```
+--------------------------------------------------------------+
|                                    |  X                      |
|                                    |  U n B                  |
|        maquete 3D                  | Universidade de Brasília|
|        (arrastar gira)             |  Brasília, DF           |
|             ou                     |  Federal, desde 1962    |
|        foto em alta                |                         |
|        definição                   |  00.000  estudantes     |
|                                    |  0.000   professores    |
|                                    |  00%     com doutorado  |
|                                    |  000     cursos         |
|  [Maquete] [Fotos 1/6]             |  Sobre, cursos, site    |
|  Foto: autor, licença              |  Fonte: INEP 2025       |
|  < anterior na rota                |  próxima na rota >      |
+--------------------------------------------------------------+
           60% esquerda                    40% direita
```

- No celular: imagem em cima, informações embaixo.
- Cada universidade tem link próprio (`#/unb`), para compartilhar.
- Sem foto boa disponível: a tela usa o relevo da região em close. Nunca foto esticada.

### 6. Chegada ao Chuí
**Função:** recompensa e convite.
**Rolagem:** a câmera sobe, a luz fica dourada e a rota inteira aparece. Texto: "Você atravessou o Brasil por 116 universidades." Botões: "Ver a viagem de novo" e "Fontes e créditos". "Explorar o mapa" entra no marco 3, junto com o mapa livre.

### 7. Mapa livre
**Função:** uso como ferramenta. Arrastar, aproximar, girar. Filtros por região e por tipo (federal, estadual, municipal). Disponível a qualquer momento, não só no fim. **Fica para o marco 3.**

### 8. Fontes e créditos
Origem e ano de cada dado, autor e licença de cada foto, aviso de que é um projeto independente, sem vínculo com o MEC ou com as universidades.

## Interface fixa
Nome do site, busca (atalho `/`), índice de regiões, "Viajar sozinho". Nada além disso.

---

## Dados

| Dado | Fonte | Situação |
|---|---|---|
| Lista oficial, estudantes, professores, titulação, cursos | Censo da Educação Superior 2025, INEP | Aberto e extraído. As 116 somam o mesmo total que o INEP publica. Exceção: a UFAL aparece com 2.176 estudantes, número errado na origem; o site mostra "Em verificação". |
| Produção científica (artigos, citações) | OpenAlex | Testado. Responde ao vivo no navegador, sem chave, com limite diário por visitante. |
| Coordenadas, fundação, site | Wikidata | As 116 estão posicionadas: 80 confirmadas por duas fontes, 36 decididas uma a uma pelo endereço do INEP. Faltam o ano de fundação de UFR, UFJ, UnirG, Unitins, UENP e Unicentro. |
| Relevo | AWS Terrain Tiles | No site. 75 MB no total, em blocos: só carrega o trecho perto da câmera. |
| Divisas dos estados | IBGE | No site. |
| Cidades, rios e estradas | OpenStreetMap | No site, com o crédito exigido. |
| Prédios dos campi | OpenStreetMap | Testado em 8 campi. Todos têm prédios mapeados; altura real, quase só UnB e USP. |
| Fotos | Wikimedia Commons | No site em 77 universidades, com autor e licença em cada foto. |

**Sobre uma API de cada universidade:** não recomendo. Não há padrão entre elas, e os números não seriam comparáveis. O censo do INEP cobre todas com o mesmo critério. O número de estudantes fica salvo no site (muda uma vez por ano) e a produção científica vem ao vivo, com cópia salva caso a API falhe.

**Fotos:** só com licença livre e autor creditado, com 1.920 px ou mais. A escolha é manual, porque a busca traz logotipos e eventos misturados. As demais dependem de haver foto livre em alta; sem foto, a tela mostra só o campus 3D.

**Universidades novas:** a Federal Indígena e a Federal do Esporte foram criadas por lei em 2026 e ainda não estão no censo. Proposta: pontos vazados, "em implantação", fora da conta das 116.

## Campus 3D

As 116 universidades têm um campus 3D leve e inteiro, gerado do OpenStreetMap (13 KB compactados cada, em média; 75 KB o maior). O limite é o contorno do campus no mapa; UFV e UFAM não têm contorno registrado, e o delas foi traçado à mão sobre ruas, mata e prédios. Prédios que faltam no mapa vêm da base por satélite da Microsoft. Alturas sem registro e árvores são aproximadas. Cada universidade mostra um campus (ou um conjunto vizinho, como em Niterói e Sobral), não todas as unidades.

Arrastar move o terreno, como no Google Earth: o ponto agarrado fica embaixo do cursor. Botão direito, Shift ou Ctrl com arrasto giram e inclinam; a roda aproxima do cursor; dois dedos aproximam, giram e inclinam. Clicar em um prédio leva a câmera até ele.

Para refazer: `tools/9a-area.mjs` baixa a área completa, `tools/9b-satelite.mjs` busca os contornos por satélite e `tools/9-campus.mjs` gera os arquivos.

A UnB tem também uma maquete detalhada do Instituto Central de Ciências. Novas maquetes detalhadas estão suspensas por enquanto.

## Formato e desempenho

- Pasta com `index.html`, dados, fotos e maquetes, pronta para o GitHub Pages. Um arquivo único ficaria pesado demais com 116 fotos.
- Fotos e maquetes carregam só quando a universidade é aberta.
- Celular: relevo mais leve e as mesmas funções.
- Sem 3D no aparelho, ou com leitor de tela: lista completa com busca e as mesmas informações.
- Quem pede menos movimento no sistema recebe cortes simples no lugar dos voos.

## Restrições

- Sem logotipos ou brasões das universidades.
- Sem foto de licença duvidosa.
- Todo número com fonte e ano.

## Marcos

1. **O mapa:** abertura, relevo, 116 pontos, busca e viagem. Pronto.
2. **Campus 3D leve para as 116.** Pronto.
3. **Fotos em alta para todas**, com licença livre e autor creditado. Feito em 77; as outras aguardam foto livre.
