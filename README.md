[![make.fun · u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7](https://make.fun/badge/u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7.svg)](https://make.fun/bounty/u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7)
[![rank](https://make.fun/badge/u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7/oy-builds/loaf-achieved-20261214/rank.svg)](https://make.fun/bounty/u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7)
[![reward](https://make.fun/badge/u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7/oy-builds/loaf-achieved-20261214/reward.svg)](https://make.fun/bounty/u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7)

# Loaf Achieved

A tiny, earnest kitchen robot lost its fight with a bag of flour — apron and
face dusted white, one glowing eye wide, the other squinting with pride —
but it won the war: both arms hoist a hilariously lopsided sourdough loaf
that sags toward the edge of its board like it might slide off at any second.

The whole 1024×1024 scene is drawn procedurally in `main.ts`: warm kitchen,
window light, shelf jars, a tipped-over flour bag, and the robot centre-frame.
No image assets, no dependencies, no network — shapes are rasterised into an
RGBA pixel buffer and encoded as PNG by hand (zlib deflate + CRC32). A seeded
PRNG makes the flour speckles deterministic, so every run is byte-identical.

## Run

```sh
node main.ts
```

Writes `/output/entry.png` (falling back to `./output/entry.png` if `/output`
is not writable) and prints the byte size and dimensions.
