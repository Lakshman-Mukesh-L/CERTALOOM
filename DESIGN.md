# CERTALOOM design direction

Reading this as: a credential vault app and its public landing page, for professionals who keep certifications, in a monochrome "document and record" style. Dial: ENERGY 2 / RHYTHM 2 / MOTION 1.

## Identity
A certificate is a printed document; CERTALOOM is the record that keeps it. The design pairs the two: classic engraved-style serif headings (the certificate) over a precise, archival sans interface (the record).

## Palette (black and white first)
| Token | Light | Dark | Use |
|---|---|---|---|
| paper | #FFFFFF | #000000 | page and card surface |
| ink | #000000 | #FFFFFF | text, primary buttons, sidebar |
| wash | #F7F7F7 | #141414 | quiet fills, hover |
| rule | #E2E2E2 | #262626 | hairline borders |
| muted | #525252 | #A3A3A3 | secondary text |
| seal | #0E7A4B | #3DD68C | the one accent: verified state only |

Amber (#B45309) and red (#C42B1C) appear only for expiring and error states.

## Type
- Libre Caslon Text: page titles and the landing headline. Reason: the face of printed certificates.
- IBM Plex Sans: all interface text. Reason: archival, institutional, clear tabular numerals.
- IBM Plex Mono: credential IDs and verification codes only (real identifiers, not decoration).

## Shape
- Radius: 4px controls, 8px cards and modals. No pills except status chips.
- Shadow: modals and menus only. Everything else sits flat on hairline rules.
- Motion: hover and press states, and modal open. No looping or scroll-reveal.

## Motif
The double hairline rule (the edge of a certificate frame) marks the one featured record on a screen.
