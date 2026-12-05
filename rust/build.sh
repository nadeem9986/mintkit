#!/bin/sh
# Builds ../mintkit-core.wasm. Gate: fmt, clippy (warnings denied), tests, then release build.
set -e
cd "$(dirname "$0")"
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test --release
cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/mintkit_core.wasm ../mintkit-core.wasm
ls -l ../mintkit-core.wasm
