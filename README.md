# Σ Sigma OS — Restore Session

A fake-desktop hacking puzzle game in pure HTML/CSS/JS. No build step, no dependencies. Open `index.html` and jack in.

## The game
The master key (32 hex chars) has been split into **four segments** scattered across a dying corporate OS. Dig through the
Intranet, read your coworkers' mail, and break into root on the Terminal. Then assemble the key, run the Decoder, and verify the
protocol code before the **TRACE** hits 100%.

- **4 puzzle segments**, each hidden differently (nested archives, CSS "redaction", a backwards email, a root-only file behind a password you have to social-engineer).
- **Terminal** with `ls`, `cd`, `cat`, `sudo`, `rev`, tab completion, history, `hint`, and a few easter eggs.
- **Mail** that arrives during play, including one very legit yacht offer.
- **Firewall minigame**: click red hostiles, avoid blue friendlies, 3 shields, combo multiplier, difficulty that ramps up.
- **Trace meter**: rises over time and with mistakes, falls when you beat the firewall. At 100% you lose.
- **3 difficulties** (Casual / Normal / Σ Sigma), **score & ranks** (D → S → Σ), **15 achievements**, local **Hall of Fame**.
- Every run randomizes the key, the protocol code, and the password.
