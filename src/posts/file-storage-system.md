---
title: "Inside file-storage-system"
date: "2026-12-30"
repo: "https://github.com/theumang100/file-storage-system"
excerpt: "A C11 userspace block storage engine with a checksummed superblock, 128-byte inodes, a sharded LRU cache, and no journal."
---

This walkthrough is based on the public repo [file-storage-system](https://github.com/theumang100/file-storage-system): the README, `include/fss.h`, `src/internal.h`, `src/fs.c`, `src/dev.c`, `src/cache.c`, `src/cli.c`, `src/crc32.c`, the unit and stress tests, and the bench, profile, and CI files. It does not add results that those files do not show.

## What it is

The README describes a userspace block storage engine for Linux. It stores named files and directories in one image file or on a raw block device. Programs talk to it through `libfss` or the `fss` command. The image is not mounted as a kernel filesystem.

The Makefile builds with `-std=c11`. Debug, release, profile, ASan, and TSan variants land under `build/`.

Durability is defined at `fss_sync` and `fss_close`. There is no journal. A crash between those points can lose recent writes or leak blocks.

## On-disk layout

Block 0 holds a checksummed superblock. The superblock is not cached. `super_encode` writes the fields into the first 120 bytes of the block and stores a CRC32 of those bytes at offset 120. `super_decode` recomputes that checksum and rejects a mismatch, a wrong magic (`FSS1`), or a version other than 1.

After the superblock come the allocation bitmap (one bit per block, least-significant bit first), the inode table, and the data blocks. Inodes are 128 bytes. Inode 0 is reserved. Inode 1 is `/`.

Each inode has 10 direct pointers, one single-indirect block, and one double-indirect block. The README says that with 4 KiB blocks this addresses a bit over 4 GiB. `max_file_bytes` computes that limit from the block size: 10 direct blocks, plus one pointer block of 4-byte entries, plus a double-indirect table of the same width.

A directory is a file of fixed 128-byte entries. Each entry stores a name, an inode number, and a generation. Names are at most 115 bytes (`FSS_NAME_MAX`). Holes read as zeros and are not allocated: a zero pointer in `inode_io_read` fills the destination with zeros and does not touch the device.

## Device I/O

`src/dev.c` opens either a regular file or a block device. A block device size comes from `BLKGETSIZE64`. Anything that is neither a regular file nor a block device is rejected with `ENOTBLK`.

Reads and writes use `pread` and `pwrite`. Buffers are allocated with `posix_memalign`. The alignment is 4096 bytes, or the block size when the block size is larger. `--direct` / `o_direct` asks for `O_DIRECT`. If the kernel rejects that flag with `EINVAL` or `EOPNOTSUPP`, the open falls back to buffered I/O. The CLI prints `O_DIRECT unavailable, using buffered I/O` when that happens.

`flock` keeps a second opener out: exclusive for read-write, shared for read-only. A conflicting lock returns `EBUSY`.

When the cache is off, `inode_io_read` gathers a run of full blocks that are physically contiguous and issues them as one I/O, up to 64 blocks. A write-back flush sorts dirty blocks and writes consecutive runs together, also capped at 256 blocks per run.

## Cache

The cache is off when the handle is opened with `cache_bytes == 0`. Otherwise it is split into up to 16 shards (`FSS_CACHE_SHARDS`). If the cache holds fewer blocks than 16, the shard count drops to the block count. Each shard has its own mutex, hash table, and LRU list.

A full-block overwrite does not read the old block first. Write-through pushes a block to the device before the call returns. Write-back marks it dirty and writes it on eviction, `fss_sync`, or close. A read-only open forces write-back off. `fss_info` reports hits, misses, evictions, writebacks, and device block counts.

The CLI default is a 16 MiB cache in write-through mode. `--no-cache`, `--writeback`, `--cache-mb`, and `--direct` change that.

## Concurrency

One process may share a single open handle across threads. `fss_close` must be the last use of the handle.

The README states a fixed lock order:

1. `sync_lock` — shared by every call, exclusive in `fss_sync`
2. inode `pthread_rwlock` — parent before child when both are held
3. allocator mutex — bitmap and the inode freelist
4. cache shard mutex

Reads take the inode lock shared, so readers of different files, and readers of the same file, run together. Writers of different files do not share an inode lock. Allocation is serialized. The generation stored in the directory entry makes a lookup fail if that inode number was freed and reused.

## Library and CLI

`include/fss.h` is the public API. Paths are absolute (`/docs/notes.txt`). Calls return 0 on success and a negative errno on failure.

The library covers format, open, sync, close, mkdir, rmdir, create, unlink, truncate, write, read, stat, list, and info. `examples/basic.c` formats an 8 MiB image, creates `/docs/hello.txt`, writes a line, and reads it back.

The `fss` command exposes format, info, mkdir, rmdir, ls, create, put, get, cat, stat, and rm. `format` will not overwrite an existing file unless `-f` is passed. Size arguments accept a bare byte count or a K/M/G suffix with a 1024-based multiplier.

## Tests and CI

`tests/test_unit.c` covers CRC32, round-trips, holes, truncate, a 5 MiB file that uses indirect blocks, space returned on unlink, cache hits, write-back eviction, `O_DIRECT` when the host allows it, `ENOSPC`, and a bad superblock checksum.

`tests/test_stress.c` runs four threads. Each worker creates and deletes private files across 40 rounds. Readers and writers also share one file on disjoint regions. The test then reopens the image to check the write-back flush.

`make test`, `make test-asan`, and `make test-tsan` run both binaries. GitHub Actions runs those three targets and `scripts/smoke.sh` on Ubuntu. The README says debug, ASan, and TSan runs of the unit and stress tests passed in the environment recorded there.

## Benchmarks

`scripts/bench.sh` builds the release binary and runs `fss-bench --compare --direct`. The workload is a 64 MiB image, 4 threads, 4 files of 4 MiB (16 MiB total), and 64 KiB calls. Cached runs use a 32 MiB cache, so the working set fits. `O_DIRECT` is on. `mb_s` is MiB/s with a 1024-based divisor. Latency is per `fss_read` / `fss_write` call.

The README records two consecutive runs on this setup:

- Linux 6.12.115+ x86_64
- gcc 13.3.0
- 4 vCPUs, Intel Xeon, 2400 MHz
- 16387320 kB MemTotal
- image file on ext4 (`/dev/vdc`)

The numbers below are copied from that table. They are not a new measurement.

Run 1:

- write, cache off: 44.44 MiB/s, 5548.57 µs average latency
- write, write-through: 108.88 MiB/s, 2233.25 µs
- write, write-back, calls only: 1240.47 MiB/s, 185.42 µs
- sync, write-back flush: 215.68 MiB/s, 0.0742 s total
- read, cold open, cache off: 190.12 MiB/s, 1177.69 µs
- read, second pass, cache off: 203.30 MiB/s, 1167.98 µs
- read, cold open, write-through: 398.29 MiB/s, 546.46 µs (5203 hits, 4101 misses)
- read, second pass, write-through: 3911.03 MiB/s, 42.54 µs (9304 hits, 0 misses)

Run 2:

- write, cache off: 40.09 MiB/s, 6126.12 µs
- write, write-through: 175.31 MiB/s, 1402.21 µs
- write, write-back, calls only: 1590.57 MiB/s, 151.82 µs
- sync, write-back flush: 218.72 MiB/s, 0.0732 s total
- read, cold open, cache off: 222.12 MiB/s, 1101.57 µs
- read, second pass, cache off: 224.99 MiB/s, 1092.91 µs
- read, cold open, write-through: 492.16 MiB/s, 490.31 µs (5203 hits, 4101 misses)
- read, second pass, write-through: 6168.58 MiB/s, 32.65 µs (9304 hits, 0 misses)

Write-back calls return after updating the cache. The data is not durable until the later flush or close finishes. With `O_DIRECT` and the cache off, the second read pass stays near the first. The cached second pass is a full hit. The cached cold pass is not a pure miss: indirect-pointer blocks and directory blocks are reused while the file data is faulted in.

## Profiling

`scripts/profile.sh` builds `build/profile/fss-bench` with `-pg -no-pie`, runs a single-threaded write and two read passes, and writes `reports/gprof.txt`. The script uses one thread so the profile is not split across threads.

On the run recorded in the README, gprof reported 0.06 seconds of sampled time. `read_ptrs` (decoding an indirect block) was 66.67% of that and `verify_files` was 33.33%. The README notes that the sample is short, so the split is coarse, and that each logical block re-reads its pointer block from the cache.

## Limitations

There is no journal. Crash consistency is not provided between `fss_sync` or `fss_close` points. The engine is a userspace library and CLI, not a mounted filesystem. `O_DIRECT` is requested, not guaranteed. The benchmark numbers belong to the machine and the two runs named in the README.
