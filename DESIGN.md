# Design

Where design work starts. Decision contracts in `docs/decisions/` own every
rule; this file holds values and points at the contract that owns each element.

## Values

Source: `app/globals.css`. Update this section when that source changes.

| Token | Light | Dark |
| --- | --- | --- |
| `--background` | `oklch(1 0 0)` | `oklch(0.147 0.004 49.25)` |
| `--foreground` | `oklch(0.147 0.004 49.25)` | `oklch(0.985 0.001 106.423)` |
| `--card` | `oklch(1 0 0)` | `oklch(0.216 0.006 56.043)` |
| `--primary` | `oklch(0.508 0.118 165.612)` | `oklch(0.432 0.095 166.913)` |
| `--primary-foreground` | `oklch(0.979 0.021 166.113)` | `oklch(0.979 0.021 166.113)` |
| `--muted` | `oklch(0.97 0.001 106.424)` | `oklch(0.268 0.007 34.298)` |
| `--muted-foreground` | `oklch(0.553 0.013 58.071)` | `oklch(0.709 0.01 56.259)` |
| `--destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` |
| `--border` | `oklch(0.923 0.003 48.717)` | `oklch(1 0 0 / 10%)` |

Text roles: body and headings use `--font-sans` (Pretendard, `app/layout.tsx`); code uses `--font-mono` (Geist Mono).
Radius and spacing: `--radius` is `0.625rem`; spacing follows the Tailwind scale.

## Components

Source: `components/ui/`. Update this section when it changes.

- `Alert`
- `Badge`
- `Button`
- `Card`
- `Command`
- `Dialog`
- `Empty`
- `Field`
- `InputGroup`
- `Input`
- `Label`
- `Popover`
- `ScrollArea`
- `Separator`
- `Sheet`
- `Skeleton`
- `Textarea`

## Rejected patterns

- Hand-built markup for UI that shadcn already provides → [ui-composition](docs/decisions/ui-composition.md)
- Per-screen arbitrary colors instead of semantic tokens → [ui-composition](docs/decisions/ui-composition.md)
- CSS filters on Kakao map tiles → [map-visual-style](docs/decisions/map-visual-style.md)
- Emoji or generic object icons as place images → [map-visual-style](docs/decisions/map-visual-style.md)
- Crowd level shown by color alone → [map-visual-style](docs/decisions/map-visual-style.md)

## Map

- General controls, panels, overlays, and feedback states → [ui-composition](docs/decisions/ui-composition.md)
- Page shell, layout width, and responsive stacking → [ui-composition](docs/decisions/ui-composition.md)
- Base map and pastel wash layer → [map-visual-style](docs/decisions/map-visual-style.md)
- Place representative image → [map-visual-style](docs/decisions/map-visual-style.md)
- On-map crowd level (border color and people icons) → [map-visual-style](docs/decisions/map-visual-style.md)
