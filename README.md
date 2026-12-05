# mintkit

**Free tools that run in your browser.** No sign-up, no uploads, no tracking of your files — every tool works fully client-side.

Live: https://nadeem9986.github.io/mintkit/

## Tools (93)

- **Text:** Word Counter, Case Converter, Lorem Ipsum, Slug Generator, Text Diff, List Sorter & Cleaner, Markdown Preview, Morse Translator (with audio), Text to Binary/Hex, NATO Alphabet, Roman Numerals, Text Statistics, Find & Replace, Extract Emails/Links, Number to Words (incl. lakh/crore)
- **Developer:** JSON Formatter, Base64, URL Encoder, JWT Decoder, Regex Tester, Timestamp Converter, UUID Generator, Hash Generator, HTML Entities, Color Converter, Base Converter, HMAC Generator, Cron Helper, Chmod Calculator, URL Parser, HTTP Status Codes, User Agent Parser, JSON to YAML, JSON to TypeScript, SQL Formatter
- **Data:** CSV ↔ JSON, CSV Viewer, JSON Diff
- **Images:** Compressor, Converter (PNG/JPEG/WebP), Resizer, Cropper, Image to Base64, Metadata Remover, Favicon Generator
- **Utilities:** Unit Converter, Percentage Calculator, Date Difference, Stopwatch & Timer, Random Picker, Aspect Ratio, EMI Calculator, Scientific Calculator, Age Calculator, BMI Calculator, Text to Speech
- **Security:** Password Generator, Password Strength Checker, TOTP Authenticator (offline)
- **Design:** Contrast Checker, Palette Generator, Gradient Generator, Box Shadow, Image Color Picker, SVG Placeholder
- **Business:** GST Calculator, SIP Calculator, Compound Interest, Tip Splitter, Invoice Generator
- **Converters:** PDF to Word, PDF to Text, PDF to JPG/PNG, Word to PDF, Word to Text & HTML, Excel to CSV & JSON, CSV to Excel, Text to PDF
- **Daily:** Currency Converter (ECB rates via Frankfurter, the only network call), Income Tax Calculator (India, new vs old regime), Compress Image to KB, Compress PDF, Time Zone Converter, Sign PDF
- **Files & PDF:** QR Code Generator, Merge PDF, Images to PDF, ZIP Creator, File Inspector, Split PDF, Rotate & Delete PDF Pages, PDF Page Numbers & Watermark, ZIP Extractor

## Performance and accuracy

Line diff runs in Rust compiled to WebAssembly (`rust/`) with a JavaScript fallback. See [LANGUAGES.md](LANGUAGES.md) for which language each task uses and the measurements. Known-answer tests live in `tests/`.

## Design

- Single-page app, clean URLs (GitHub Pages 404 redirect trick), instant navigation
- Ctrl/Cmd+K fuzzy search across all tools
- Pinned favorites and recent tools (localStorage)
- Light/dark theme, [Departure Mono](https://departuremono.com) (SIL OFL) for headings

## Privacy

Everything runs locally in the browser. Files dropped into any tool are processed with JavaScript on your device and never sent to a server.

## Credits

Vendored libraries: [pdf.js](https://mozilla.github.io/pdf.js/) (Apache-2.0), [mammoth.js](https://github.com/mwilliamson/mammoth.js) (BSD-2), [SheetJS](https://sheetjs.com) (Apache-2.0), [JSZip](https://stuk.github.io/jszip/) (MIT), [pdf-lib](https://pdf-lib.js.org) (MIT), [qrcodejs](https://github.com/davidshimjs/qrcodejs) (MIT), [Departure Mono](https://departuremono.com) (SIL OFL 1.1).

Inspired by browser-first tools sites like [Jellykit](https://jellykit.site/), [it-tools](https://github.com/CorentinTh/it-tools) and [Omatsuri](https://omatsuri.app) — mintkit's code and design are original.

## License

MIT
