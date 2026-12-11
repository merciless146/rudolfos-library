/* dvdcss/compare.c - the byte-for-byte check of RudolfOS docs/plan-1.6.4.md Part 18, item 6: libdvdcss's own CSS routines, as
 * TinyCC (the package's bundle) compiles them and as GCC -O2 does, given the same random inputs, must give the same bytes.
 * It holds none of libdvdcss's code: it includes VideoLAN's own src/css.c (from the release dvdcss/check.sh fetched into a
 * throwaway folder, checked against the pinned SHA-256) so that css.c's own routines can be called, and is built as a shared
 * library next to the release's other sources, by each compiler. dvdcss/driver.c loads it and writes what rudolf_compare
 * writes; check.sh compares the two outputs. Nothing of it is kept or published. GPL-2.0-or-later. */
#include "css.c"

static uint64_t rr = 0x9e3779b97f4a7c15ULL;
static uint8_t rnd(void) { rr ^= rr << 13; rr ^= rr >> 7; rr ^= rr << 17; return (uint8_t)(rr >> 29); }
static void fill(uint8_t *p, int n) { while (n-- > 0) *p++ = rnd(); }
static void put(FILE *o, const void *p, int n) { fwrite(p, 1, (size_t)n, o); }
static void puti(FILE *o, int v) { fwrite(&v, sizeof v, 1, o); }

/* what each routine gives: N rounds of the fast ones, fewer of the searches; the disc-key search (CrackDiscKey) CRACKS times */
int rudolf_compare(FILE *o, int n, int cracks)
{
	for (int i = 0; i < n; i++) {
		/* the authentication's key cipher, every key type and variant */
		uint8_t ch[10], k[5] = { 0 }; fill(ch, 10);
		CryptKey(i % 3, rnd() % 32, ch, k); put(o, k, 5);
		/* the disc and title key cipher, both ways */
		uint8_t a[5], b[5], r[5] = { 0 }; fill(a, 5); fill(b, 5);
		DecryptKey(rnd(), a, b, r); put(o, r, 5);
		dvd_key dk, tk; fill(dk, sizeof dk); fill(tk, sizeof tk);
		DecryptTitleKey(dk, tk); put(o, tk, sizeof tk);
		/* a sector unscrambled (marked scrambled, so every byte past the header goes through the cipher) */
		uint8_t sec[DVDCSS_BLOCK_SIZE]; fill(sec, sizeof sec); sec[0x14] |= 0x30;
		dvd_key kk; fill(kk, sizeof kk);
		puti(o, dvdcss_unscramble(kk, sec)); put(o, sec, sizeof sec);
		/* the title-key recovery from a sector's known plain text */
		if (i % 500 == 0) {
			uint8_t c[10], d[10], seed[5], key[5] = { 0 }; fill(c, 10); fill(d, 10); fill(seed, 5);
			puti(o, RecoverTitleKey(0, c, d, seed, key)); put(o, key, 5);
		}
	}
	for (int i = 0; i < cracks; i++) { uint8_t dk[5]; fill(dk, 5); puti(o, CrackDiscKey(dk)); put(o, dk, 5); }
	return fflush(o);
}
