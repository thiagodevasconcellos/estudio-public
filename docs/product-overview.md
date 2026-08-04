# Product Overview

Estudio is a browser-based multitrack player built for rehearsal and focused listening.

The core interaction model combines:

- synchronized stem playback
- a shared transport clock
- waveform-driven navigation
- loop automation
- saved playlists
- visual organization around library, transport, mix, and markers

From an engineering perspective, the interesting part is not the domain alone. The product has to coordinate decoding, transport state, per-lane controls, cached waveform presentation, and user persistence without collapsing into a fragile UI.
