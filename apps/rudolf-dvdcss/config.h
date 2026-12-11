/* config.h for libdvdcss on Rudolf OS: what libdvdcss's own configure script finds on Rudolf OS (Linux, glibc, x86_64), so
 * that rudolf-dvdcss can build libdvdcss with TinyCC and no shell, make or configure (RudolfOS docs/plan-1.6.4.md Part 18,
 * item 6). dvdcss/check.sh compares it with the config.h VideoLAN's configure writes for the pinned release, for every macro
 * libdvdcss's sources test. No code of libdvdcss is here. RUDOLF_DVDCSS_VERSION is given by rudolf-dvdcss (-D).
 * GPL-2.0-or-later. */
#ifndef RUDOLF_DVDCSS_CONFIG_H
#define RUDOLF_DVDCSS_CONFIG_H

/* the headers Rudolf OS has (TinyCC's bundle holds those libdvdcss includes) */
#define HAVE_ERRNO_H 1
#define HAVE_FCNTL_H 1
#define HAVE_LIMITS_H 1
#define HAVE_PWD_H 1
#define HAVE_STDINT_H 1
#define HAVE_STDLIB_H 1
#define HAVE_STRINGS_H 1
#define HAVE_STRING_H 1
#define HAVE_SYS_IOCTL_H 1
#define HAVE_SYS_PARAM_H 1
#define HAVE_SYS_STAT_H 1
#define HAVE_SYS_TYPES_H 1
#define HAVE_SYS_UIO_H 1
#define HAVE_UNISTD_H 1
#define STDC_HEADERS 1

/* Linux's DVD requests are in linux/cdrom.h, with Linux's dvd_struct */
#define DVD_STRUCT_IN_LINUX_CDROM_H 1
#define HAVE_LINUX_DVD_STRUCT 1

/* open()'s flag for binary files: none on Linux */
#define O_BINARY 0

/* the library's calls marked as exported (dvdcss.h) */
#define SUPPORT_ATTRIBUTE_VISIBILITY_DEFAULT 1

/* files past 2 GB (a DVD image) */
#define _FILE_OFFSET_BITS 64

#define PACKAGE "libdvdcss"
#define PACKAGE_NAME "libdvdcss"
#define PACKAGE_TARNAME "libdvdcss"
#define PACKAGE_VERSION RUDOLF_DVDCSS_VERSION
#define PACKAGE_STRING "libdvdcss " RUDOLF_DVDCSS_VERSION
#define VERSION RUDOLF_DVDCSS_VERSION

#endif
