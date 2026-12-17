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
- Arena viva: rio de éter animado, brasas, rachaduras em torres feridas, partículas, projéteis,
  knockback/atordoamento, prévia de posicionamento e sons sintetizados (Web Audio, com mudo)

## Arquitetura
- `src/simulation.js` — motor/simulação puro e compartilhado (regras, IA, torres, vitória)
- `src/main.js` — renderização Canvas, HUD, partículas e áudio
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
