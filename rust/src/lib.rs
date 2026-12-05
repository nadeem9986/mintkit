//! Line diff for mintkit: Myers' O(ND) algorithm with the linear-space
//! "middle snake" refinement (Myers 1986, section 4b).
//!
//! The JavaScript side maps every distinct line to a `u32` id and calls
//! [`diff`]. The result is a sequence of [`EQ`], [`DEL`] and [`ADD`] ops.

use std::alloc::{alloc, dealloc, Layout};

/// Line present in both inputs.
pub const EQ: u8 = 0;
/// Line only in the first input.
pub const DEL: u8 = 1;
/// Line only in the second input.
pub const ADD: u8 = 2;

/// Computes a minimal edit script turning `a` into `b`.
pub fn diff(a: &[u32], b: &[u32]) -> Vec<u8> {
    let mut ops = Vec::with_capacity(a.len().max(b.len()));
    solve(a, b, &mut ops);
    ops
}

fn solve(a: &[u32], b: &[u32], ops: &mut Vec<u8>) {
    let prefix = a.iter().zip(b).take_while(|(x, y)| x == y).count();
    ops.extend(std::iter::repeat_n(EQ, prefix));
    let (a, b) = (&a[prefix..], &b[prefix..]);
    let suffix = a
        .iter()
        .rev()
        .zip(b.iter().rev())
        .take_while(|(x, y)| x == y)
        .count();
    let (a, b) = (&a[..a.len() - suffix], &b[..b.len() - suffix]);

    if a.is_empty() {
        ops.extend(std::iter::repeat_n(ADD, b.len()));
    } else if b.is_empty() {
        ops.extend(std::iter::repeat_n(DEL, a.len()));
    } else {
        let (x0, y0, x1, y1) = middle_snake(a, b);
        solve(&a[..x0], &b[..y0], ops);
        ops.extend(std::iter::repeat_n(EQ, x1 - x0));
        solve(&a[x1..], &b[y1..], ops);
    }
    ops.extend(std::iter::repeat_n(EQ, suffix));
}

/// Returns `(x0, y0, x1, y1)`: a snake on an optimal path, which splits the
/// problem into two strictly smaller ones. Requires non-empty inputs whose
/// first and last elements differ, so the edit distance is at least 2.
fn middle_snake(a: &[u32], b: &[u32]) -> (usize, usize, usize, usize) {
    let n = a.len() as isize;
    let m = b.len() as isize;
    let delta = n - m;
    let odd = delta & 1 == 1;
    let max = (n + m + 1) / 2;
    let off = max + 1;
    let size = (2 * max + 3) as usize;
    let mut vf = vec![0isize; size];
    let mut vb = vec![0isize; size];
    let at = |k: isize| (off + k) as usize;

    for d in 0..=max {
        let mut k = -d;
        while k <= d {
            let mut x = if k == -d || (k != d && vf[at(k - 1)] < vf[at(k + 1)]) {
                vf[at(k + 1)]
            } else {
                vf[at(k - 1)] + 1
            };
            let (x0, y0) = (x, x - k);
            let mut y = y0;
            while x < n && y < m && a[x as usize] == b[y as usize] {
                x += 1;
                y += 1;
            }
            vf[at(k)] = x;
            if odd && (delta - (d - 1)..=delta + (d - 1)).contains(&k) && x + vb[at(delta - k)] >= n
            {
                return (x0 as usize, y0 as usize, x as usize, y as usize);
            }
            k += 2;
        }
        let mut k = -d;
        while k <= d {
            let mut x = if k == -d || (k != d && vb[at(k - 1)] < vb[at(k + 1)]) {
                vb[at(k + 1)]
            } else {
                vb[at(k - 1)] + 1
            };
            let (x0, y0) = (x, x - k);
            let mut y = y0;
            while x < n && y < m && a[(n - 1 - x) as usize] == b[(m - 1 - y) as usize] {
                x += 1;
                y += 1;
            }
            vb[at(k)] = x;
            if !odd && (delta - d..=delta + d).contains(&k) && x + vf[at(delta - k)] >= n {
                return (
                    (n - x) as usize,
                    (m - y) as usize,
                    (n - x0) as usize,
                    (m - y0) as usize,
                );
            }
            k += 2;
        }
    }
    unreachable!("middle snake always exists for non-empty inputs")
}

// ---- C ABI used from JavaScript (no wasm-bindgen needed) ----------------

fn layout(len: usize) -> Layout {
    // Size is at least 1 so the pointer is always a real allocation, and the
    // 4-byte alignment lets JavaScript view the block as `u32`s.
    Layout::from_size_align(len.max(1), 4).expect("valid layout")
}

/// Allocates `len` bytes (4-byte aligned) inside the module.
#[no_mangle]
pub extern "C" fn mk_alloc(len: usize) -> *mut u8 {
    // SAFETY: the layout has non-zero size.
    unsafe { alloc(layout(len)) }
}

/// Frees a block from [`mk_alloc`] or [`mk_diff`].
///
/// # Safety
/// `ptr` must come from this module with the same `len`, and be freed once.
#[no_mangle]
pub unsafe extern "C" fn mk_free(ptr: *mut u8, len: usize) {
    dealloc(ptr, layout(len));
}

/// Diffs two `u32` arrays at `a`/`b` (element counts `an`/`bn`). Returns a
/// pointer to the op bytes and writes their count to `out_len`. Free the
/// result with [`mk_free`] using `out_len`.
///
/// # Safety
/// `a` and `b` must point to `an`/`bn` aligned `u32`s (they may be empty),
/// and `out_len` to a writable `usize`.
#[no_mangle]
pub unsafe extern "C" fn mk_diff(
    a: *const u32,
    an: usize,
    b: *const u32,
    bn: usize,
    out_len: *mut usize,
) -> *mut u8 {
    let ops = diff(
        std::slice::from_raw_parts(a, an),
        std::slice::from_raw_parts(b, bn),
    );
    *out_len = ops.len();
    let p = mk_alloc(ops.len());
    std::ptr::copy_nonoverlapping(ops.as_ptr(), p, ops.len());
    p
}

#[cfg(test)]
mod tests {
    use super::*;

    fn apply(a: &[u32], b: &[u32], ops: &[u8]) -> (usize, Vec<u32>) {
        let (mut i, mut j, mut edits) = (0, 0, 0);
        let mut out = Vec::new();
        for &op in ops {
            match op {
                EQ => {
                    assert_eq!(a[i], b[j]);
                    out.push(a[i]);
                    i += 1;
                    j += 1;
                }
                DEL => {
                    i += 1;
                    edits += 1;
                }
                _ => {
                    j += 1;
                    edits += 1;
                }
            }
        }
        assert_eq!((i, j), (a.len(), b.len()));
        (edits, out)
    }

    fn lcs_len(a: &[u32], b: &[u32]) -> usize {
        let mut dp = vec![vec![0usize; b.len() + 1]; a.len() + 1];
        for i in (0..a.len()).rev() {
            for j in (0..b.len()).rev() {
                dp[i][j] = if a[i] == b[j] {
                    dp[i + 1][j + 1] + 1
                } else {
                    dp[i + 1][j].max(dp[i][j + 1])
                };
            }
        }
        dp[0][0]
    }

    #[test]
    fn known_cases() {
        assert_eq!(diff(&[], &[]), Vec::<u8>::new());
        assert_eq!(diff(&[1, 2], &[1, 2]), vec![EQ, EQ]);
        assert_eq!(diff(&[], &[1]), vec![ADD]);
        assert_eq!(diff(&[1], &[]), vec![DEL]);
        let ops = diff(&[1, 2, 3], &[1, 3, 4]);
        assert_eq!(apply(&[1, 2, 3], &[1, 3, 4], &ops).0, 2);
    }

    #[test]
    fn optimal_against_lcs_on_random_inputs() {
        let mut seed = 0x1234_5678u32;
        let mut next = move || {
            seed ^= seed << 13;
            seed ^= seed >> 17;
            seed ^= seed << 5;
            seed
        };
        for _ in 0..2000 {
            let la = (next() % 40) as usize;
            let lb = (next() % 40) as usize;
            let alpha = next() % 5 + 1;
            let a: Vec<u32> = (0..la).map(|_| next() % alpha).collect();
            let b: Vec<u32> = (0..lb).map(|_| next() % alpha).collect();
            let ops = diff(&a, &b);
            let (edits, common) = apply(&a, &b, &ops);
            let l = lcs_len(&a, &b);
            assert_eq!(common.len(), l, "a={a:?} b={b:?}");
            assert_eq!(edits, la + lb - 2 * l);
        }
    }

    #[test]
    fn large_inputs_beyond_u16_lcs() {
        let a: Vec<u32> = (0..100_000).collect();
        let mut b = a.clone();
        b.retain(|x| x % 1000 != 7);
        let ops = diff(&a, &b);
        assert_eq!(ops.iter().filter(|&&o| o == DEL).count(), 100);
        assert_eq!(ops.iter().filter(|&&o| o == ADD).count(), 0);
    }

    #[test]
    fn c_abi_round_trip_including_empty_inputs() {
        for (a, b) in [
            (vec![], vec![]),
            (vec![1u32, 2], vec![]),
            (vec![], vec![7u32]),
            (vec![1, 2, 3], vec![1, 3]),
        ] {
            let mut n = 0usize;
            // SAFETY: pointers come from the slices above and `n` is writable.
            let (ptr, ops) = unsafe {
                let p = mk_diff(a.as_ptr(), a.len(), b.as_ptr(), b.len(), &mut n);
                (p, std::slice::from_raw_parts(p, n).to_vec())
            };
            assert_eq!(ops, diff(&a, &b));
            // SAFETY: allocated by `mk_diff` with length `n`.
            unsafe { mk_free(ptr, n) };
        }
    }
}
