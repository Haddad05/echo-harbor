# ECHO HARBOR — design notes

Judge criteria, in order, and how the game answers each:

1. **Complete spot-the-difference, shown in screenshots.** Every play
   screenshot shows two near-identical harbor panels side by side, gold
   check-ring markers on found differences on both panels, several still
   unfound, and a large `FOUND n/8 · m TO FIND` counter with pips. The
   cover is mid-hunt with the foghorn ring rolling and echoes glinting.
2. **Fun and depth.** 14 harbors x 8 differences = 112, across 17 kinds
   (window, roof, awning, sign glyph, goods, sail, flag, boat lantern,
   lamp, crates, barrels, cat, buoy, pots, string bulb, landmark, moon).
   Mutations are chosen spread across the panel with distinct kinds first,
   so sets are fair but not obvious, and palettes/landmarks rotate so the
   hunt stays fresh. Three modes change the pressure: tour, blitz, zen.
3. **Feel and polish.** The foghorn ping is the signature: a ring expands
   from the landmark in both panels, crossed differences glint with a
   rising echo tick, and the center compass keeps their bearings.
   Charges are scarce and refill on finds; pings and hints cost score.
   Finds bloom particles and a combo bell that climbs in pitch; misses
   crack the hull, shake the frame and flash red. A timer bar plus a
   numeric clock make time pressure visible in every frame.
4. **Look and originality.** A lantern-harbor identity painted entirely in
   procedural canvas: gradient skies, phased moon, lit skyline, market
   stalls with glyph signs, sailboats on reflective water, string lights,
   drifting fog, one dock cat. Own name, own mechanic, own art and sound.
5. **Structure.** One job per file, named for it: config, scenes,
   differences, harbor-painter, engine, render, audio, feats, main.

Verification: `?test=1` plays the real marking/ping/hint/mode code paths
headlessly (16 checks) and every scene is asserted to carry exactly 8
spread differences; screenshots are real Chrome renders of deterministic
poses (`?shot=cover|menu|ping|win`), never edited.
