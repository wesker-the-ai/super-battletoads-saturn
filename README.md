# Super Battletoads for Sega Saturn

An unofficial port of the arcade game **Battletoads** (Rare / Electronic Arts, 1994) to the Sega Saturn.
Version 1.0.1.

Nothing of the game is distributed here. The repository holds a **web patcher**: it builds the Saturn disc
from your own arcade ROMs, in your browser, and nothing is uploaded anywhere.

**Patcher: <https://wesker-the-ai.github.io/super-battletoads-saturn/>**

The six levels are there with their bosses, the bonus stage, the calls between levels, the ending and the title's
demonstrations, for one to three players.

## What you need

The MAME set `btoads`, as `btoads.zip` or as its four files:

| File | Size | CRC-32 |
|---|---|---|
| `bt.u102` | 32,768 | `A90B911A` |
| `btc0-p0.u120` | 4,194,304 | `0DFD1E35` |
| `btc0-p1.u121` | 4,194,304 | `DF7487E1` |
| `btc0-s.u109` | 2,097,152 | `D9612DDB` |

The files are told apart by their contents, so their names do not matter.

To play: a Sega Saturn of any region (or an emulator). **No RAM cartridge is needed.** The game keeps the arcade's
speed at 60 and at 50 Hz.

## How to use it

1. Open the patcher and choose `btoads.zip`.
2. Choose where to save the disc.
3. Press **Build**. It takes about two minutes, most of it recording the music, and every file is checked against its
   expected CRC-32 when it is done.

The result is laid out as Redump does: `Super Battletoads (v1.0.1).cue`, with
`Super Battletoads (v1.0.1) (Track 01).bin` (MODE1/2352) and nine audio tracks, about 600 MB. Burn it as a CD, or
use it with an optical drive emulator or an emulator. Chrome and Edge write the folder where you choose; other
browsers download it as one ZIP (not compressed).

The patcher also runs from a copy of the `docs` folder on your computer: open `index.html` and, if it asks for
it, choose `super-battletoads-saturn-v1.0.1.patch`, which is next to it.

## Controls

| Button | Action |
|---|---|
| B | Attack; pick up what is on the ground |
| C | Jump |
| A | Throw what the toad is holding (attack and jump together do it too) |
| L, R | Run (or tap left or right twice) |
| Start | Pause; on the second and third pad, join the game |
| A + B + C + Start | Back to the title |

What A, B, C, X, Y, Z, L and R do can be changed in OPTIONS, CONTROLS. The stick and the triggers of the 3D Control
Pad work as well. The third player needs a multitap.

Some things to try:

- Keep hitting an enemy: when it is weak enough, the next blow is one of the toad's big ones.
- Attack while running, in the air, or with an enemy at each side.
- Up close, grab an enemy and throw it at the others.
- Attack next to one lying on the ground.
- Hit the flies: the toad eats them and gets some energy back.

## Options

| | |
|---|---|
| DIFFICULTY | 1 to 6 |
| LIVES | 1 to 5 |
| CREDITS | 1 to 9 |
| MUSIC, SOUND, BLOOD | Music on or off, stereo or mono, with or without blood |
| CONTROLS | What each button does |
| SOUND TEST | The music and the effects |
| RECORDS | The two tables: kills and time |

The options and the records are saved in the console's own memory (`BATTLETOADS`, comment `SETTINGS`).

## Reporting a problem

If the game stops, it shows a screen with numbers or with the name of a file. Please send a photo of it, and say
what was happening, in [Issues](../../issues).

## Changes

- **1.0.1**
  - On a real Saturn, the game no longer slows down when the screen scrolls at its fastest, as it does when the last
    enemy falls and you can go on.
  - The enemies are in the arcade's colours. On the Dark Queen's ship, General Vermin and others took another enemy's
    when several were on the screen, most of the rats came out orange and the second one in the washroom was wrong too.
    In level 1 the toughest rats were grey, and a pig and two more rats had colours that were not theirs.
  - The music goes on as the arcade's does: the opening of each tune is heard once, and then it goes round on the beat.
    It used to stop at the end of its track, after about four minutes, and begin again from the opening. The tracks are
    longer now (the disc is about 600 MB), and the first notes of levels 1 and 2 and of the bosses are no longer lost.
  - The announcer says the toad's name once, when you choose it, as in the arcade. It was said twice after a continue
    and also at every life lost, and in level 4 only Rash's was there.
  - A toad that is crushed drops what it is carrying: the club, the laser gun, a crate or an enemy.
  - Korpse Kount: Start ends the count of the enemy on the screen, showing its total, and goes on to the next one. It no
    longer skips the whole count.
  - The last few pictures that were not the arcade's now are: the blood of the big blows, the sparks, the snow off the
    snowmen and the green spray of the jabs.
  - Level 1: the pigs and the rats no longer carry a second shadow that did not touch the ground, and the pigs with the
    electric mace have a shadow.
- **1.0.0**: first release.

## How it works

The Saturn program is new, written in C for the console's own hardware: the pictures are drawn by the VDP1 and the
VDP2 and the effects are played by the SCSP, with the music on audio tracks. How everything moves and fights was
measured on the arcade game.

The patch file holds that program and, for each file of the disc, its layout: how many pictures and of what size, in
what order, for how long. Where there is something of the game (pictures, colours, sounds, texts, and some tables of
the arcade's program) the patch is blank. The patcher reads those pieces from your ROMs, checks each one, packs them
and writes the disc: `docs/sacar.js` and `docs/sacar2.js` read the pieces, `docs/compone.js` puts together the
pictures that are made of others, `docs/sbtpatch.js` builds the files and the disc, and `docs/sbtdeflate.js` packs
them the same way in every browser, so that the result can be checked.

The effects and the music are not in the ROMs as recordings: the patcher runs the arcade's own sound program on a
model of its sound board (a Z80 and a BSMT2000 chip) and records what it plays. Each tune is then laid on its track
going round as many times as fit.

## Credits and licences

- Port: [wesker-the-ai](https://github.com/wesker-the-ai), with Claude (Anthropic).
- The Saturn program is built with [libyaul](https://github.com/yaul-org/libyaul) (MIT); the notice is in
  `THIRD-PARTY-NOTICES.md`.
- The model of the sound chip follows MAME's (Aaron Giles, Paul Leaman, Miguel Angel Horna, Mao and cam900), through
  libvgm; BSD, 3 clauses, also in `THIRD-PARTY-NOTICES.md`.
- The patcher's own code is under the MIT licence (`LICENSE`).

*Battletoads* is a trademark of Rare Limited. This is a fan project, not affiliated with or endorsed by Rare,
Microsoft, Electronic Arts or Sega.
