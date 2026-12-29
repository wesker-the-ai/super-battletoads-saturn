# Super Battletoads for Sega Saturn

An unofficial port of the arcade game **Battletoads** (Rare / Electronic Arts, 1994) to the Sega Saturn.
Version 1.0.4.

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

The result is laid out as Redump does: `Super Battletoads (v1.0.4).cue`, with
`Super Battletoads (v1.0.4) (Track 01).bin` (MODE1/2352) and nine audio tracks, about 600 MB. Burn it as a CD, or
use it with an optical drive emulator or an emulator. Chrome and Edge write the folder where you choose; other
browsers download it as one ZIP (not compressed).

The patcher also runs from a copy of the `docs` folder on your computer: open `index.html` and, if it asks for
it, choose `super-battletoads-saturn-v1.0.4.patch`, which is next to it.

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

- **1.0.4**
  - The club was cut, and away from the toads' hands, as they swung it. It is whole now, in their hands, and comes down
    with its trail, as in the arcade. Picked up, it is in the toad's hand at once.
  - The laser rifle, the crates and the enemies are in the toads' hands in every move of the three of them. The enemies
    held overhead faced the wrong way, and the crates are carried on their side, as in the arcade.
  - More than a hundred pictures that had a piece missing are whole: hands, feet and faces of the toads in many moves,
    tails of the rats, General Slaughter's horns and Rabid Roodolph's antlers, the explosion of the crates.
  - Rash jumped ahead for an instant when he skidded on the ice, and some rats of level 2 lay a little above the snow.
  - Started without the Saturn's BIOS in some emulators (reported with YabaSanshiro), the first screens could stay
    black, with only their sound, until the first demonstration. The game now gets the sprite chip ready before them.
- **1.0.3**
  - Some enemies come only with two or three players, or while no life has been lost. They were missing from levels
    1, 2, 3 and 5, so a good player, or a full team, now has more of them to fight.
  - With three players, the enemies' blows take more energy, as in the arcade.
  - UGLY MUG's eyes, in the pit, move as in the arcade: they float for a while, go back into his head, turn red, and
    dart out. His head can only be hurt, and only spits discs, once both of its eyes are gone.
  - In the pit, Pimple's special attack went through SNAPPA without hurting it, and Zitz's and Rash's could miss it too.
    The three of them kill it now. The ball of each toad follows the arcade's path, hits one enemy at a time, and
    takes a part of UGLY MUG's energy instead of finishing it at once.
  - The flies come in the arcade's groups, by the number of players and the difficulty, and loop as they do there.
    Levels 2 and 3 were one fly short each time.
  - The two EYE BALLs of the pit that give a special attack come in from the sides, and stay for as long, as in the
    arcade.
  - Enemies and toads tremble for an instant when they take a light blow.
  - General Slaughter, booted, always flies towards the middle of the screen, as in the arcade, and so do the toads
    that he throws. Near an edge, they went off the screen.
  - The loose black dots in the background of level 2 and the green bit that followed Rash's jumping kick are gone.
  - Pimple, hit while he held an enemy up, was drawn as Zitz for an instant. Rash was cut in half as he landed from his
    flip kick, and he can walk as soon as he lands, as in the arcade.
- **1.0.2**
  - The screen where you enter your initials at the end of the game: its instructions were loose letters.
  - Sounds that are made of several at once are whole again: a crate blowing up, General Slaughter when he
    is thrown at the screen, and SNAPPA and UGLY MUG bursting in the pit.
  - General Vermin and Rabid Roodolph have a cry for a blow and another one for the last blow, as in the arcade. They
    came at random.
  - In the calls before each level, the picture and its static start together. For an instant, some showed the character
    without static, and others the static without the character.
  - The club and the laser gun fall from the toad's hands as soon as the level is won. Thrown at the enemies, they wear
    out too. The club that the toad drops in fright, such as when General Slaughter arrives, stays on the ground instead
    of vanishing.
  - BLOOD OFF works in every level and with every boss.
  - The lives, the credits, CONTINUE and the choice of toad are in each toad's own colour, the same in all the levels.
  - A toad behind a club that is on the ground no longer jumps in front of it when it stomps on a rat.
  - The drill, the claw and the anvil land right on the head of every rat on the ground, and the rat stays under them
    until the toad is done, as in the arcade. Under the claw and the anvil it turned to bones at once, and with the
    laser rats the blow fell beside the head and the bones farther still.
  - The first player keeps his toad from one level to the next, also after changing it in a continue, and stays out
    if he is out of the game. Players who join in later levels see their real credits instead of 0, and one who lets
    CONTINUE run out and joins again later comes back with the credits he had left.
  - Korpse Kount: the 50 of the Termination Bonus are added to the total of the toad that wins it, each kill goes to the
    toad that makes it (it could go to another one who had hit the same enemy before), a draw has no winner, and the
    table lights up and moves at the arcade's pace.
  - After a continue, the toad gets up where it fell, as in the arcade; it used to come down from above. The same when
    General Slaughter throws it at the screen, and for a second or third player who joins the game.
  - In Karnath's lair, the rats could not reach a second or third player who had just joined.
  - On the ship's ladders, the toad carries the club and the laser gun on its back.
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
