# ✦ Santuários de Éter

Arena estratégica **original** em tempo real: ruínas flutuantes onde facções disputam núcleos de éter.
Cartas, personagens, nomes, visuais e lore 100% autorais — inspirado apenas na essência competitiva
do gênero (baralho, recurso que regenera e torres).

**Jogar:** https://iranvilacas.github.io/santuarios-de-eter/

## O jogo
- Batalha 1v1 contra IA tática (defende enxames com área, tanques com enxame/suporte, contra-ataca com éter cheio)
- 8 cartas originais: Sentinela de Ferro, Caçadora de Brasa, Lâmina Veloz, Enxame de Faíscas,
  Mortar de Cinzas, Explosão Solar, Pulso de Éter e Colosso de Pedra
- Baralho de 8, mão de 4 + próxima carta, éter 0–10 (×2 no último minuto), 3 min + morte súbita
- 2 Torres Guardiãs + Torre do Núcleo por lado; derrubar guardiã abre posicionamento avançado
- Coleção: níveis 1–11, cartas duplicadas + ouro para evoluir (+10% vida/dano por nível), recompensas por partida; **baús** de Madeira/Real/Lendário (ouro + cópias sorteadas, raridade garantida nos maiores, teto de armazenamento por nível e conversão automática do excedente em ouro, tudo transacional e idempotente por txId); upgrade **transacional** (débito atômico de duplicadas+ouro, idempotente por txId, excedente no nível máximo vira ouro)
- **Visual pseudo-3D (v2):** arena em perspectiva sobre ilha flutuante (penhasco, céu com ilhas
  distantes), gramado texturizado tile a tile, estradas de pedra, rio de éter animado com pontes
  de madeira (tábuas, postes, cordas e tochas acesas), árvores/rochas/cristais, torres-santuário
  de pedra cilíndricas com ameias, estandartes, janelas acesas, cristal de éter flutuante,
  rachaduras e fumaça conforme o dano, e **personagens vetoriais detalhados e animados**
  (armadura/escudo/espada, arqueira encapuzada com arco, assassina de adagas duplas, faíscas
  aladas, mortar com canhão, colosso de pedra com núcleo brilhante) — de costas subindo,
  de frente descendo, com sombra, anel do time, retratos nas cartas e ordenação por profundidade.
  Tudo desenhado por código em `src/render3d.js`, sem assets externos e sem copiar visuais de
  nenhum jogo existente; partículas, tremida de tela, projéteis com brilho, knockback/
  atordoamento, prévia fantasma de posicionamento e sons sintetizados (Web Audio, com mudo)

## Arquitetura
- `src/simulation.js` — motor/simulação puro e compartilhado (regras, IA, torres, vitória)
- `src/render3d.js` — renderização pseudo-3D (cenário, torres, personagens) em Canvas 2D
- `src/main.js` — HUD, cartas com retratos, partículas, tremida de tela e áudio
- `server/match-room.mjs` — **servidor autoritativo**: tick fixo 20 Hz, valida mão/éter/zona/seq,
  rejeita ações forjadas e emite snapshots `ARENA_STATE`
- `server/server.mjs` — transporte de referência HTTP+SSE sem dependências
  (em produção, trocar por ws/Socket.IO mantendo `MatchRoom` e o protocolo)

## Rodar e testar
```bash
npm test          # testes da simulação e do servidor autoritativo
npm start         # http://localhost:8080
npm run server    # servidor autoritativo :8787
```

## Balanceamento
Ajuste custo/vida/dano/velocidade em `CARDS` (`src/simulation.js`) e o comportamento da IA em
`aiThink`. Relações: enxame vence tanque, área vence enxame, assassina vence suporte,
estrutura atrai e bombardeia, colosso foca torres.

## Próximos passos
Multiplayer 1v1 com ws/Socket.IO + autenticação, matchmaking/rating, reconexão, coleção e níveis
de cartas, sprites/áudio dedicados, PWA/mobile e persistência pós-partida (só do resultado do servidor).

---
<!-- marca-iran-vilacas -->
### ✦ Marca do autor

<p align="center"><img src="https://raw.githubusercontent.com/IranVilacas/IranVilacas/main/assets/marca-iran.jpg" alt="Marca de Iran Vilacas" width="420"></p>

**Iran Vilacas** — Analista de Desenvolvimento Jr. | Sistemas de Informação  
[GitHub](https://github.com/IranVilacas) · [LinkedIn](https://www.linkedin.com/in/iran-vilacas-0ba99320a/) · Rio das Ostras/RJ, Brasil

> Construído com curiosidade, código e persistência. — **Iran Vilacas**
