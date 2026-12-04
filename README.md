# Σ Sigma OS — Until Dawn

A dark-web horror hacking game in pure HTML/CSS/JS. No build step, no dependencies. Open `index.html` and jack in.

## The game
It's 10:00 PM in apartment 4C. The master key for your machine has been cut into **six segments** and scattered across the
dark net, your inbox and your own filesystem. Find them, join them, `decrypt` the key in the terminal, and verify the code
**before 6:00 AM**.

Something walks the halls of this building at night. When you hear footsteps, **turn off your lights (L)** and **don't move**.

### Three nights
Beat a night to unlock the next one. Same core loop every time (find 6 pieces, decrypt, verify, survive), but each night
hides the key in new ways and adds a new threat.
- **Night 1: Apartment 4C**: the original night.
- **Night 2: The Night Shift**: you're the night guard downstairs. Seven new hiding methods (writing on a basement wall you
  have to enhance on camera, a Caesar-shifted note, text buried in badge-reader firmware, a password-locked zip, an
  elevator lamp blinking morse, a process hiding from `ps`, a photo's metadata) plus **security cameras**: watch it climb
  from the basement to your door.
- **Night 3: Last Light**: back in 4C with a mix of old and new methods, cameras, **blackouts** where you only see what
  your flashlight points at (`breaker` fixes it), and **the Watcher**: when your webcam turns on, cover it fast or it comes.

### Features
- **Different every night**: 6 of 9 hiding methods are picked at random each run and shuffled into a random key order
  (dollhouse attic, redacted case file, backwards email, root-only file, numbers-station broadcast, unlisted site's source,
  base64 forum post, needle-in-a-haystack syslog, PIN vault). Addresses, passwords, frequencies, the Index order, dead
  sites and the PIN are all randomized too. Random night events: power flickers, your webcam light turning on, network
  outages, phone calls and creepy mail.
- **Onyx Browser**: random `.onyx` addresses each run, editable address bar, circuit-building load times, failed connections,
  dead links, a honeypot, a captcha gate, bookmarks, and a numbers-station site that's only on air at odd hours.
- **Terminal-driven hacking**: `netscan` finds unlisted sites, `curl` reveals what pages hide in their source, `radio` tunes
  into a numbers station, `sudo` with a password you socially engineer, `decrypt` for the final key, plus tab completion,
  history, `man` pages and easter eggs.
- **The Visitor**: footsteps, knocking, heartbeat audio, a lights-off stillness check, and a jumpscare if it hears you.
- **Dread**: the night gets worse the longer you last. The screen darkens and grains, a dissonant drone creeps in, the Visitor comes
  more often, and after 3 AM things get personal: a figure in your screen's reflection, the terminal typing by itself, your notes
  writing themselves, whispers, fake-out footsteps and faces that flash for a single frame.
- **Firewall fights**: click red, avoid blue, 3 shields, combos. Lose and they leak your address, and the Visitor comes sooner.
- **Night clock**: dawn is your deadline. Hints and wrong answers burn time.
- 3 difficulties, score & ranks (D → Σ), 19 achievements, local Hall of Fame, synthesized ambient horror audio.
