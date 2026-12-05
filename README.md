# mintkit

**Free tools that run in your browser.** No sign-up, no uploads, no tracking of your files — every tool works fully client-side.

Live: https://nadeem9986.github.io/mintkit/

## Tools (37)

- **Text:** Word Counter, Case Converter, Lorem Ipsum, Slug Generator, Text Diff, List Sorter & Cleaner, Markdown Preview, Morse Translator (with audio)
- **Developer:** JSON Formatter, Base64, URL Encoder, JWT Decoder, Regex Tester, Timestamp Converter, UUID Generator, Hash Generator, HTML Entities, Color Converter
- **Data:** CSV ↔ JSON, CSV Viewer, JSON Diff
- **Images:** Compressor, Converter (PNG/JPEG/WebP), Resizer, Cropper
- **Utilities:** Unit Converter, Percentage Calculator, Date Difference, Stopwatch & Timer, Random Picker, Aspect Ratio, EMI Calculator
- **Security:** Password Generator, Password Strength Checker, TOTP Authenticator (offline)
- **Files & PDF:** QR Code Generator, Merge PDF, Images to PDF, ZIP Creator, File Inspector

## Design

- Single-page app, clean URLs (GitHub Pages 404 redirect trick), instant navigation
- Ctrl/Cmd+K fuzzy search across all tools
- Pinned favorites and recent tools (localStorage)
- Light/dark theme, [Departure Mono](https://departuremono.com) (SIL OFL) for headings

## Privacy

Everything runs locally in the browser. Files dropped into any tool are processed with JavaScript on your device and never sent to a server.

## Credits

Vendored libraries: [JSZip](https://stuk.github.io/jszip/) (MIT), [pdf-lib](https://pdf-lib.js.org) (MIT), [qrcodejs](https://github.com/davidshimjs/qrcodejs) (MIT), [Departure Mono](https://departuremono.com) (SIL OFL 1.1).

Inspired by browser-first tools sites like [Jellykit](https://jellykit.site/), [it-tools](https://github.com/CorentinTh/it-tools) and [Omatsuri](https://omatsuri.app) — mintkit's code and design are original.

## License

MIT
