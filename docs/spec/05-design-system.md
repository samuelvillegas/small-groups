# 05 · Design System

**Status: UPDATED, ready for review** (15 dic 2026). Extracted from the canvas (version `1797374067-a268` and later). Implemented with **Tailwind CSS v4** tokens (`@theme`) and Svelte components in `src/lib/ui/` (doc 01).

### What changed in this version

| Change | Why |
|---|---|
| Contrast ratios **measured** for every text/background pair, with rules for which pairs are allowed | Accessibility; `accent` text on `paper` measured 1.99:1 |
| Type and spacing **scales** taken from the canvas | Consistency across ~40 boards |
| Components added for the new screens: meeting rows, date chips, QR screen, birthday row, "Guardado" status, overflow menu, photo slot, sessions list… | Prototype updates, doc 02 |
| Tailwind `@theme` block, self-hosted fonts, Lucide icons | Stack decided (doc 01) |
| Same features on phone and desktop; phone first | Review 15 dic |
| `es-CL` formats for dates, times and phones | Decision 15 dic (Chile) |

---

## 1. Look

Warm paper background, dark espresso ink and one bold orange accent. Headlines are **condensed, uppercase, extra-bold grotesque**, paired with an **italic serif** for warmth ("Cada casa, una familia."). Pills and rounded cards, no gradients, no emoji.

Participant screens use the **sky blue** background, so the attendance page feels different from the staff app.

## 2. Color tokens

| Token | Hex | Use |
|---|---|---|
| `paper` | `#F1EDE6` | App background; text on dark surfaces |
| `ink` | `#2B221C` | Primary text, dark headers, selected states, checked boxes, dark buttons |
| `accent` | `#F0952A` | Primary action **fill** ("Tomar asistencia", "Marcar mi asistencia"), focus ring, initials on ink avatars, big names on ink ("SOFÍA") |
| `rust` | `#9E4426` | Text links and secondary actions ("Cambiar", "No estoy en la lista"), **Baja**, destructive actions ("Archivar grupo", "Cancelar esta junta"), alert numbers |
| `ink-2` | `#5C5047` | Secondary text |
| `ink-3` | `#6E6258` | Tertiary text (meta lines, captions) |
| `muted` | `#A89C8E` | **Decorative only**: icons, "No" marks, disabled outlines |
| `line` | `#E6DDCD` | Card borders, dividers |
| `line-2` | `#D9CFC3` | Input borders; sub-text **on ink** |
| `line-3` | `#CFC4B4` | Unselected chip and option borders |
| `surface` | `#FFFFFF` | Cards, inputs, checked attendance rows |
| `surface-off` | `#E9E2D6` | Unchecked attendance rows, tracks, info boxes |
| `sky` | `#BCD0E3` | Participant screens (attendance page) |
| `rust-soft` | `#F6E4DC` | Alert card background ("Hace tiempo no los vemos") |
| `success` | `#2F7A3E` | Positive confirmation ("Guardado"), sparingly |

### 2.1 Contrast (measured, WCAG 2.2)

Normal text needs **≥ 4.5:1**. Large text (≥ 24 px, or ≥ 18.66 px bold) and icons need **≥ 3:1**.

| Text | on paper | on surface | on surface-off | on sky | on ink |
|---|---|---|---|---|---|
| `ink` | 13.35 ✅ | 15.58 ✅ | — | 9.84 ✅ | — |
| `ink-2` | 6.68 ✅ | 7.80 ✅ | 6.06 ✅ | 4.93 ✅ | — |
| `ink-3` | 5.07 ✅ | 5.91 ✅ | 4.59 ✅ | — | — |
| `rust` | 5.44 ✅ | 6.35 ✅ | — | — | — |
| `success` | 4.53 ✅ (just) | 5.28 ✅ | — | — | — |
| `accent` | **1.99 ❌** | ❌ | ❌ | ❌ | 6.70 ✅ |
| `muted` | **2.30 ❌** | **2.69 ❌** | ❌ | ❌ | — |
| `paper` / `line-2` | — | — | — | — | 13.35 ✅ / 10.13 ✅ |

`rust` on `rust-soft`: 5.15 ✅. `ink` on an `accent` fill: 6.70 ✅.

**Rules:**
1. **Orange is never text on light backgrounds.** Use it as a **fill with `ink` text** (primary buttons), or as text/icons **on `ink`**.
2. **`muted` is never used for text**, not even small labels. Use `ink-3`.
3. `success` on `paper` only just passes: use it at ≥ 14 px bold, or on `surface`.
4. Status is never shown by color alone. Chips carry words ("Baja", "Cancelada"), and dot strips have an accessible label ("Asistió a 2 de 6").

## 3. Typography

| Token | Spec | Use |
|---|---|---|
| `font-display` (`.disp`) | **Bricolage Grotesque** 800, `font-stretch: 78%`, uppercase, `letter-spacing: -0.015em`, `line-height: .86` | Screen titles ("¿QUIÉN VINO HOY?"), big numbers, group names |
| `font-serif` (`.ser`) | **Instrument Serif** italic 400 | Taglines and greetings ("Hola de nuevo,", "¡Qué bueno verte hoy!") |
| `font-body` | Bricolage Grotesque 400–700, `system-ui` fallback | Everything else |
| `micro` (`.mic`) | 11 px, 700, `letter-spacing: .09em`, uppercase | Eyebrows ("JUNTA DE HOY · LOS PINOS"), tags |

**Type scale** (the sizes the canvas uses; stick to these):

| Role | Size |
|---|---|
| micro / tags | 11–12 px |
| meta, captions | 13 px |
| body, list rows | 14–15 px |
| buttons, inputs | 16 px (inputs ≥ 16 px so iOS doesn't zoom) |
| section titles (`.disp`) | 24–28 px |
| screen titles (`.disp`) | 32–34 px (mobile), 52–56 px (desktop / hero) |
| hero numbers ("12", "81%") | 52–56 px |

**Fonts:** self-hosted WOFF2 via **Fontsource** (`@fontsource-variable/bricolage-grotesque`, `@fontsource/instrument-serif`), subset to Latin + Latin Extended (Spanish accents). This keeps them working offline in the PWA, with no calls to Google Fonts. Use `font-display: swap`.

## 4. Shape, spacing, layout

- **Spacing scale** (px): **2 · 4 · 6 · 8 · 10 · 12 · 14 · 16 · 24** (gaps), plus 20 / 24 / 32 for screen padding. 12 px is the default gap between cards.
- **Radius:**
  - **pill 999 px:** buttons, chips, bottom nav, tags
  - **12–16 px:** cards, inputs, list rows
  - **20–24 px:** sheets, big panels
  - **3–5 px:** bars, dots, the checkbox
- **Touch targets ≥ 44 px.** Primary buttons are **52 px** tall.
- **Phone first:** designs are 390 × 844. Content fits down to **360 px** wide.
- **Desktop** (≥ 1024 px): fixed sidebar with the same 4 items as the bottom nav, content max ~1200 px. **Every feature exists on both** (review 15 dic); desktop only changes the layout (wider grids, side panels, dialogs instead of full pages).
- **Bottom nav** (mobile) / **sidebar** (desktop):
  - Leader: **Mi grupo · Juntas · Personas · Seguimiento** (Seguimiento hidden for asistentes)
  - Admin: **Grupos · Líderes · Reportes · Ajustes**
- **Safe areas:** pad the bottom nav and sticky buttons with `env(safe-area-inset-bottom)` for iPhones in standalone PWA mode.

## 5. Tailwind tokens

```css
/* src/app.css */
@import "tailwindcss";
@import "@fontsource-variable/bricolage-grotesque";
@import "@fontsource/instrument-serif/400-italic.css";

@theme {
  --color-paper: #F1EDE6;
  --color-ink: #2B221C;
  --color-ink-2: #5C5047;
  --color-ink-3: #6E6258;
  --color-muted: #A89C8E;
  --color-accent: #F0952A;
  --color-rust: #9E4426;
  --color-rust-soft: #F6E4DC;
  --color-line: #E6DDCD;
  --color-line-2: #D9CFC3;
  --color-line-3: #CFC4B4;
  --color-surface: #FFFFFF;
  --color-surface-off: #E9E2D6;
  --color-sky: #BCD0E3;
  --color-success: #2F7A3E;

  --font-display: "Bricolage Grotesque Variable", system-ui, sans-serif;
  --font-body: "Bricolage Grotesque Variable", system-ui, sans-serif;
  --font-serif: "Instrument Serif", Georgia, serif;

  --radius-card: 14px;
  --radius-sheet: 24px;
  --ease-out-soft: cubic-bezier(.2, .8, .2, 1);
}

@utility disp { font-family: var(--font-display); font-weight: 800; font-stretch: 78%;
  text-transform: uppercase; letter-spacing: -0.015em; line-height: .86; }
@utility ser  { font-family: var(--font-serif); font-style: italic; font-weight: 400; }
@utility mic  { font-size: 11px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; }
```

## 6. Components (`src/lib/ui/`)

| Group | Components |
|---|---|
| **Actions** | `Button` (accent fill, ink, ghost, rust text, destructive) · `IconButton` (requires `aria-label`) · `OverflowMenu` ("Más opciones": Compartir link, No hubo junta) · `ShareButtons` (Copiar · WhatsApp · Compartir via `navigator.share`) |
| **Inputs** | `TextField` · `EmailField` · `PhoneField` (+56 prefix, E.164) · `DateField` (DD/MM/AAAA, full date) · `TimeField` (shows "8:00 PM") · `Select` · `Checkbox` · `SegmentedToggle` (Junta semanal / especial; filters +2 / +3 semanas / +1 mes) · `DateChips` ("Jue 18 · día habitual", "Otro día") · `RoleOption` (Participante / Asistente cards) · `OtpInput` (6 digits, `autocomplete="one-time-code"`) |
| **Lists & rows** | `GroupCard` (with attendance bar) · `PersonRow` · `AttendanceToggleRow` (`aria-pressed`, "Marcó por link · 8:04 PM") · `NameOptionRow` (participant list, initials + name only) · `MeetingRow` (date block, title, meta, tag Semanal / Especial / Cancelada) · `BirthdayRow` · `MissingRow` (dot strip + Llamar / Escribir) · `LiveList` ("Ya marcaron · En vivo") · `SessionRow` (Sesiones activas) |
| **Data display** | `StatCard` · `StatusBadge` (Activo / Baja / Sin líder) · `Tag` · `Avatar` (initials; ink with orange letters, or paper) · `DotStrip` (last 6, `role="img"` + label) · `BarChart8` (last 8, `role="img"` + label) · `Counter` ("9 de 14 presentes" + bar) |
| **Feedback** | `SaveStatus` ("Guardado" / "Guardando…" / "Sin conexión · se guardará al volver", `role="status"`) · `AlertCard` (rust-soft) · `EmptyState` · `Toast` with **Deshacer** (archive, cancel) · `InstallPrompt` |
| **Layout** | `BottomNav` · `Sidebar` · `ScreenHeader` (back button, eyebrow, `.disp` title, `.ser` subtitle) · `Sheet` · `Dialog` · `PictureSlot` (group photo; initials on a tint when empty) |
| **Special screens** | `QrScreen` (large QR, short URL, live counter, keeps the screen awake with the Wake Lock API) · `ParticipantShell` (sky background, minimal JS) |

**Icons:** **Lucide** (`@lucide/svelte`), stroke icons as on the canvas, 1.75–2 px stroke. Decorative icons get `aria-hidden="true"`; meaningful ones get a label.

## 7. Motion

The keyframes already on the canvas:
- `dcPage` (page enter), `dcTrack` (title letter-spacing reveal), `dcPop`, `dcRise`, `dcSettle` (splash letters), `dcType`, `dcUp`, `dcDrop`, `dcGrow` (bars), `dcWipe` (header)
- all use `cubic-bezier(.2,.8,.2,1)` at 0.4–0.8 s

Copy them from the canvas's `<helmet><style>` blocks into `app.css`.
- **Every animation is off under `prefers-reduced-motion`.**
- A tap on an attendance row responds instantly; the "Guardado" status changes after the save. No spinner blocks the list.

## 8. Formats (es-CL)

- **Dates:** "Jue 11 dic", "Jueves 11 de diciembre". **Times:** "8:00 PM" (12-hour, as designed). Both use `Intl.DateTimeFormat('es-CL', { timeZone: church.timezone, hour12: true })`.
- **Phones:** typed as local numbers ("9 1234 5678"), stored as E.164 (`+56912345678`), shown as "+56 9 1234 5678".
- **Percentages:** "81%" as on the canvas [DECIDE: or "81 %"].
- **Plurals:** "1 semana" / "5 semanas", "1 persona" / "14 personas".

## 9. Accessibility checklist

- **Structure:** real `<button>`, `<a href>`, `<label for>`; toggles use `aria-pressed`; the participant list is a radio group.
- **Focus:** 3 px `accent` outline with 2 px offset (from the canvas), never removed.
- **Contrast:** follows §2.1.
- **Size and zoom:** 44 px targets; inputs ≥ 16 px; the layout works at 200 % zoom and 360 px wide.
- **Live updates** (counter, "Guardado", live list) are announced politely (`aria-live="polite"`), not on every tap.
- **Language:** `lang="es-CL"` on the document.

## 10. Source of truth

**The canvas is the visual source of truth:** https://claude.ai/artifact/Uui8TJBF3cDyPf9uDQZsUC. Each board is plain HTML with inline styles, so developers can copy measurements and copy text directly.
- **Where they disagree, this spec wins.** The decisions here are newer than some boards.
