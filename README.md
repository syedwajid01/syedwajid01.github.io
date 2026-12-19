# syedwajid01.github.io

Personal site of Syed Wajid, served by GitHub Pages at <https://syedwajid01.github.io/>.

It's a static site with no build step. Push to `master` and Pages serves the repository root.

## Structure

| Path | Purpose |
| --- | --- |
| `index.html` | All page content: about, experience, selected work, open source, projects |
| `css/site.css` | Layout and theme. Light by default, dark follows the visitor's OS setting |
| `js/backdrop.js` | Background that alternates between two looks on each visit: a growing tree and a rippling dot field. Add `?bg=tree` or `?bg=dots` to the URL to preview one |
| `js/main.js` | Highlights the current section in the left-hand navigation |
| `images/` | OU Notes screenshot, social preview image (`og.png`), icons and app logos (`logos/`) |
| `flutter_service_worker.js` | Removes the service worker left by the old Flutter app so returning visitors see this site |

## Editing content

All copy lives in `index.html`. Experience entries are `<li class="entry">` items, and highlights are `<li class="work">` items. If you change the job title or tagline, also update the `<meta>` description, the Open Graph tags and the JSON-LD block in `<head>`.

## Preview locally

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Motion and accessibility

- Every piece of content shows without JavaScript. The background lines are decorative only.
- When `prefers-reduced-motion` is set, the background appears as a still image, and the signature, name and entrance animations are off.
- The tree stops drawing once it finishes growing. The dot field pauses while the tab is hidden.

## Credits

Interface icons come from Solar by 480 Design (CC BY 4.0) and from Material Design Icons, both via Iconify. Fonts are Inter and JetBrains Mono, served by Google Fonts.
