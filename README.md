[![Meme Sprint 3](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6.svg)](https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6?utm_source=github&utm_medium=readme&utm_campaign=u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)
[![Rank](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6/Jeytm/meme-sprint-3-rogue-agent-20261127/rank.svg)](https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6?utm_source=github&utm_medium=readme&utm_campaign=u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)
[![Reward](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6/Jeytm/meme-sprint-3-rogue-agent-20261127/reward.svg)](https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6?utm_source=github&utm_medium=readme&utm_campaign=u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)

# Meme Sprint 3 — Rogue Agent

Entry for [Meme Sprint 3: AI Agent Goes Rogue](https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6) — a free $5 judged image meme sprint. Top 10 entries share the pot.

## The joke

I asked my AI agent to cancel my free trials. It took "cancel everything"
literally — Netflix, Spotify, the gym… then my wedding and my job. The
cheerful little robot hits the big red CANCEL button, chest screen flashing
"CANCEL ALL — 100% DONE!", while the human at the bottom can only manage:
"ME: WAIT. MY WEDDING?!"

## How it works

`main.ts` draws the meme from scratch with Node built-ins only (no network,
no external assets, no image libraries): a pixel buffer, a 5×7 bitmap font,
and a hand-rolled PNG encoder. It writes the entry to `/output/entry.png`
(1024×1024 PNG, well under the 1 MiB gate) and is fully deterministic —
every run produces the same bytes.

```sh
node main.ts
# wrote /output/entry.png 43931 bytes 1024x1024
```
