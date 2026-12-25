# Phase 03.2 — Design specification

## Purpose

The welcome screen is the first thing a signed-in desktop user sees. It has three jobs: recognise the person, show what they have earned, and take them into the workspace. It is not a dashboard. Analytics stay in the workspace's Overview.

## Placement

| Situation | Where the user goes |
|---|---|
| Desktop launch, saved session restored | `#/welcome` |
| Desktop sign-in or sign-up with no other page requested | `#/welcome` |
| Desktop launch, no session or session expired | `#/login` (expired sessions show the existing "session ended" notice) |
| "Reach Your Hall of Achievement" | `#/dashboard`, the main workspace |
| Logo in the workspace sidebar (desktop) | Back to `#/welcome` |
| Website | Unchanged: no welcome route, sign-in still opens `/dashboard` |

The screen sits inside `ProtectedRoute` but outside the workspace layout, so it has its own quiet header instead of the sidebar.

## Layout

```
┌ header ─────────────────────────────────────────────────────────┐
│ [mark] CERTALOOM                         theme  settings  [LM ▾] │
└──────────────────────────────────────────────────────────────────┘
  (LM)  Welcome back, Lakshman!                          ← serif display
        One rotating supporting line
        Profile  Lakshman Mukesh  @lakshman
        Career   Cloud engineering | "Explore your next career direction."
        About    bio | "Add a short bio so this space sounds like you."

╔══════════════════════════════════════╤═══════════════════════════╗
║ Your achievements deserve a place.   │ 5  Certificates           ║
║ Every skill you've earned…           ├───────────────────────────║
║ [ Reach Your Hall of Achievement → ] │ 2  Badges                 ║
║                                      ├───────────────────────────║
║                                      │ 2  Credentials            ║
╚══════════════════════════════════════╧═══════════════════════════╝
  60%  Complete your profile to make your achievement space yours.   Complete profile  ×
  Recently added                                     View all 9 in the Vault
  [card] [card] [card] [card]          (or the first-achievement invitation)
```

- Content width capped at 72rem (`max-w-6xl`), so very wide screens do not stretch lines.
- At widths below `lg` the figures move under the hall text as a three-column row.
- Recent cards: 4 columns at `xl`, 2 at `sm`.

## Visual decisions

- **One motif, one place.** The hall entry uses the existing `.frame-double` certificate frame. It is the only framed element on the screen, so it reads as the centrepiece. Everything else is hairline rules or plain text.
- **Figures, not cards.** The three counts are engraved numbers in Libre Caslon with tabular numerals, separated by rules inside the frame. This avoids the three-identical-boxes dashboard look.
- **Black and white.** Colour appears only where it means something: seal green on "Verified" chips, red on the error alert.
- **Type.** Libre Caslon for the greeting, hall headline and numbers; IBM Plex Sans for everything else. Labels are smaller and muted; values are ink.
- **Identity as a definition list** (Profile / Career / About) rather than a stacked bio card. Missing values become links to the Profile page, in muted text, so the gap is visible without looking like an error.
- **Avatar.** Photo when the profile has an https URL that loads; otherwise initials on an ink disc; otherwise a person icon.

## Copy

- Greeting: "Welcome back, {first name}!", else username, else "Welcome back!".
- Supporting line: one of six messages, chosen per launch and never the same as the previous launch. No AI call. Only the index is stored (`localStorage: certaloom-welcome-message`).
- Hall: "Your achievements deserve a place." / "Every skill you've earned. Every milestone you've reached. All connected in one place." / "Reach Your Hall of Achievement".
- First-time: "Your hall is ready for its first achievement." with "Add your first credential", which opens the existing add-record form.
- Error: "Your achievements could not be refreshed. Check your connection and try again." with "Try again".

## Motion

- Main action: the page fades out over 150 ms, then the workspace opens. With reduced motion turned on, it opens immediately.
- Button press scales to 98%. No entrance animations, no decorative motion.
- The workspace overview starts loading when the button is hovered or focused, so the transition does not wait for data.

## States

| State | What shows |
|---|---|
| Loading | Skeleton bars for the identity details, figures (`aria-busy`) and recent cards. The auth context's profile copy is shown at once if it belongs to the same user. |
| Existing user | Real counts and up to four most recent records. |
| First-time | Zeros (real, read from the database) and the first-achievement invitation. |
| Profile incomplete | Completion line with percentage and the missing fields; hideable for the session; never shown once complete. |
| Missing profile row | Generic greeting, fallbacks for every field, everything else works. |
| Network failure | Dashes (not zeros) in the figures, the error alert with retry, and "Recent achievements are not available right now." |
| Session expired | `ProtectedRoute` sends the user to sign-in with the expiry notice. |

## Accessibility

- Skip link to the main content; one `h1` (the greeting), `h2` for the hall and recent sections.
- Figures are a `<dl>` labelled "Your achievements", so screen readers hear "5, Certificates".
- All actions are real buttons or links, reachable by keyboard, with the app's 2 px focus outline. Nothing depends on hover.
- Account menu: `aria-expanded`/`aria-controls`, closes on Escape (focus returns to the button) and on outside click.
- Icon-only controls (Settings, Account, Hide) have accessible names.
- Reduced motion respected by the global CSS rule and by the main action's navigation.
- axe-core (WCAG 2 A/AA + best practice): 0 violations in light and dark, for the existing-user, first-time and error states.

## Window behaviour

Checked at the desktop minimum 1024×680 (no horizontal scroll, page scrolls vertically), 1280×820 (default), 1920×1080 and 2560×1440 (content capped, no overflow). No fullscreen behaviour was added.
