# Estúdio Musical

Cria músicas no navegador com um sintetizador em tempo real e exporta em MP3,
FLAC, Opus, WAV, MIDI ou stems (.zip). Opcionalmente, usa o Gemini para
transformar uma descrição em parâmetros e o Firebase para guardar faixas e
presets na nuvem.

## Como rodar

Requer Node.js 22.18 ou mais novo. O lockfile do projeto é o do
[Bun](https://bun.sh).

```bash
bun install              # ou: npm install
cp .env.example .env     # preencha GEMINI_API_KEY para usar a IA
npm run dev              # http://localhost:3000
```

Sem a chave do Gemini, o motor local continua funcionando.

## Produção

```bash
npm run build
npm start
```

| Variável | Padrão | Para que serve |
|---|---|---|
| `GEMINI_API_KEY` | (vazia) | Interpretação de pedidos com IA |
| `PORT` | `3000` | Porta do servidor |
| `PROMPT_RATE_LIMIT` | `10` | Pedidos à IA por minuto, por IP |
| `TRUST_PROXY` | `1` | Proxies na frente do servidor; use `0` se não houver |

## Scripts

| Comando | O que faz |
|---|---|
| `npm run lint` | Checagem de tipos |
| `npm test` | Testes de áudio e exportação |
| `npm run test:rules` | Testes das regras do Firestore (requer Java 21) |

## Estrutura

```
server.ts              servidor Express e rota da IA
src/App.tsx            composição da tela
src/hooks/             reprodução, downloads, biblioteca local e nuvem
src/components/        interface; o painel de instrumentos fica em synth/
src/audio/             síntese, codificadores e exportadores
src/services/          acesso ao Firestore
src/lib/               armazenamento local
```

A prévia ao vivo usa `audio/solarisSynthEngine.ts` (Web Audio) e a exportação
prioriza `audio/pureJsTrackRenderer.ts`. Ao mudar o som de um instrumento,
ajuste os dois.
