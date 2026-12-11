/* dvdcss/driver.c - runs one side of dvdcss/check.sh's comparisons (RudolfOS docs/plan-1.6.4.md Part 18, item 6):
 *   driver LIB compare N CRACKS   LIB is compare.c built with one compiler: what its rudolf_compare writes
 *   driver LIB read IMAGE         LIB is a libdvdcss (TinyCC's, as rudolf-dvdcss built it, or GCC's): IMAGE read through its
 *                                 public calls only, with the title key looked for and every block decrypted, as a player would
 * The output goes to standard output; check.sh compares the two compilers'. No libdvdcss code here. GPL-2.0-or-later. */
#include <dlfcn.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(int argc, char **argv)
{
	if (argc < 4) { fprintf(stderr, "usage: driver LIB compare N CRACKS | driver LIB read IMAGE\n"); return 2; }
	void *h = dlopen(argv[1], RTLD_NOW | RTLD_LOCAL);
	if (!h) { fprintf(stderr, "driver: %s\n", dlerror()); return 1; }
	if (!strcmp(argv[2], "compare") && argc == 5) {
		int (*f)(FILE *, int, int) = (int (*)(FILE *, int, int))dlsym(h, "rudolf_compare");
		if (!f) { fprintf(stderr, "driver: no rudolf_compare\n"); return 1; }
		return f(stdout, atoi(argv[3]), atoi(argv[4])) ? 1 : 0;
	}
	if (!strcmp(argv[2], "read")) {
		void *(*op)(const char *) = (void *(*)(const char *))dlsym(h, "dvdcss_open");
		int (*sk)(void *, int, int) = (int (*)(void *, int, int))dlsym(h, "dvdcss_seek");
		int (*rd)(void *, void *, int, int) = (int (*)(void *, void *, int, int))dlsym(h, "dvdcss_read");
		int (*cl)(void *) = (int (*)(void *))dlsym(h, "dvdcss_close");
		if (!op || !sk || !rd || !cl) { fprintf(stderr, "driver: libdvdcss's public calls are missing\n"); return 1; }
		void *d = op(argv[3]); if (!d) { fprintf(stderr, "driver: dvdcss_open refused %s\n", argv[3]); return 1; }
		/* (DVDCSS_SEEK_KEY: the title key looked for at block 0; DVDCSS_READ_DECRYPT on every read) */
		int s = sk(d, 0, 1 << 1); printf("seek %d\n", s);
		static unsigned char b[16 * 2048]; int r, tot = 0;
		while ((r = rd(d, b, 16, 1 << 0)) > 0) { fwrite(b, 2048, (size_t)r, stdout); tot += r; }
		printf("\nread %d blocks, last %d\n", tot, r);
		cl(d); return 0;
	}
	fprintf(stderr, "driver: unknown request\n"); return 2;
}
