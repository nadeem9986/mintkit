# Which language for which task

Rule: nothing moves to another language without a measured win. All numbers are
from headless Chrome on a 1-core cloud VM (`tests/bench-diff.js`, `tests/cdp.js`);
"4x" means Chrome CPU throttling at 4x slowdown, a rough stand-in for a mid-range phone.
Real phones will differ, so treat these as ratios, not promises.

| Tool / task | Language | Measured | Why |
|---|---|---|---|
| Text Diff, JSON Diff (line diff) | **Rust to WASM** (`rust/`), JS fallback | 10k lines: old LCS 1,058 ms, JS Myers 19 ms, WASM Myers 7.6 ms. 3k lines at 4x: 258 / 28 / 11 ms. Dense changes on 50k lines (every 3rd line): JS 5.2 s, WASM 1.9 s. | The big win was the algorithm (O(ND) Myers replaces an O(n*m) table that also overflowed past 65,535 matching lines and gave wrong diffs). Rust then adds roughly 2.5x on top for heavy diffs. |
| Line diff, tiny change in 50k lines | JS is as fast | JS 16 ms, WASM 24 ms (4x: 72 vs 101 ms) | Time is dominated by mapping lines to ids and copying into WASM memory, not by the diff. Kept WASM as default since heavy cases win big, JS is the automatic fallback. |
| Hash Generator (SHA-1/256/384/512) | JS calling `crypto.subtle` | native, hardware-backed | The browser's built-in code is already native. A Rust SHA would be slower and bigger. Not ported. |
| Compress image, resize, convert | JS calling canvas | native codecs | JPEG/WebP encoding runs in the browser's native encoder. Shipping a Rust encoder would add MBs for no speed gain here. Not ported. |
| PDF to Word/Text/JPG, Compress PDF | JS (pdf.js, pdf-lib) | pdf.js is the industry reference, already runs its heavy work in a worker | Rewriting a PDF engine in Rust is far beyond a measured win. Not ported. |
| Word counter, case, slug, find/replace, base64, URL/HTML encode, text to binary, Morse, NATO, regex, UUID, QR, Lorem, number to words | JS | 1.2 MB of text at 4x: counter 1.1 s, find/replace 48 ms, base64 330 ms, regex 314 ms, case 9 ms, HTML 19 ms. 5,000 UUIDs 40 ms. | Instant for realistic input. Rust would add a WASM boundary copy and complexity. The slowest, Word Counter at 1.1 s for 1.2 MB, is still far beyond normal use. |
| Calculators (EMI, GST, SIP, tax, currency, units, dates, time zones) | JS | sub-millisecond | Arithmetic on a few numbers. Accuracy matters here, not speed: see `tests/accuracy.js` (known-answer tests). |
| Markdown preview | JS | rewritten as a block parser, safe HTML escaping | Correctness issue (lists, code blocks, italics), not speed. |

## Not benchmarked (honest gaps)

- **Go and C/C++ to WASM**: not tried. Go's WASM runtime is about 2 MB before any code, and C needs Emscripten, which is not installed here. Rust produces a 22 KB module for the diff, so it is the only one worth the comparison today.
- **MD5 / file hashing** (not in `crypto.subtle`): a likely future Rust/WASM candidate, not built yet.
- Real-phone numbers: only CPU-throttled desktop Chrome was measured.

## Quality gates

Rust (`rust/build.sh`): `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`,
`cargo test --release` (includes random tests against a reference LCS and C-ABI tests for
empty inputs), then the release build to `mintkit-core.wasm`.
JS: `node tests/cdp.js tests/diff.js` (JS and WASM engines vs reference LCS, 1,500 random cases each),
`node tests/cdp.js tests/accuracy.js` (known answers for tax, EMI, GST, SIP, hashes, dates, time zones, encoders).
