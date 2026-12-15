# Design notes

The visual redesign (December 2026) was drafted by Codex and reviewed and adjusted by Claude. All styling lives in `css/style.css`.

- **Fantasy feel without image files.** A warm geometric hero and layered navy panels give the party board a distinct fantasy look, made entirely with CSS.
- **Easier to scan.** Party titles, availability ("Now" / "Starts in…"), roles and slot counts stand out more, and buttons have clear hover, press and keyboard-focus states.
- **Restyled components.** Forms, the nest picker cards, chat bubbles, the "finish your profile" gate, the `SEA [REEF]` server pill and the NSTG badges.
- **Readable colors.** Role and category colors are mixed toward light text so they stay readable on the dark background.
- **Phones.** Layouts adapt to narrow screens, and the nest picker shows two columns on phones.
- **Accessibility.** Text keeps WCAG AA contrast, focus outlines stay visible, and animations turn off for people who prefer reduced motion.
