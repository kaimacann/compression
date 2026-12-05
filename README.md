# Compression

## Overview

This repository combines assessment material with a practical guide to the C compression program. Canvas remains authoritative for assessment requirements, dates, and marking decisions.

- **Features:**
  - Encrypt and compress ordinary files into `TCMP` archives.
  - Restore and decompress supported `TCMP` archives.
  - Preserve or vectorize PNG, JPEG, and PDF files.
- **Limitations:** Vectorization is lossy; keep the original when fidelity matters.

Read the [Compression project documentation](https://kaimacann.netlify.app/compression-docs/compression/).

## Configuration

### Installation

Install Node.js, pnpm 10.30.3, a C11 compiler available as `cc`, and Make. From the repository root, install the locked Docs dependencies and start the program:

```sh
pnpm install --frozen-lockfile
make run
```

`make run` builds `compression-demo`, then asks you to create or enter a local account before opening the menu. Command-line operations also require sign-in. Choose the menu's exit option or press `Ctrl+C` to stop.

### Usage

Ordinary files become lossless `TCMP` archives, which are encrypted. The restore option decrypts an archive for decompression while leaving the archive encrypted. `decompress` accepts only `TCMP` archives.

PNG, JPEG, and PDF inputs support unchanged output or Terra sketch vector output. These media paths do not use `TCMP` encryption. The vectorizer is tuned for simple, low-detail, single-ink sketches. PDF mode attempts to rebuild a smaller PDF and exports SVG sidecars. Image inputs produce SVG.

Leave the output path blank to create a sibling file. Unchanged media keeps its extension; vectorized images use `.svg`, PDFs use `.pdf`, and byte archives use `.tcmp`.

### Makefile walkthrough

The Makefile builds one executable from the C source tree. `SOURCES` lists its translation units; `HEADERS` lists headers whose changes must trigger a rebuild. `$(CC)` is the compiler, `$(CPPFLAGS)` supplies preprocessor options, `$(CFLAGS)` selects C11 and warning flags, and `$(LDLIBS)` links the math library. Override them on the command line when needed, for example `make CC=clang` or `make CFLAGS='-std=c11 -Wall -Wextra -pedantic -g -O0'`.

| Command                 | Purpose                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| `make`                  | Build `compression-demo`; this is the default target.                                      |
| `make run`              | Build if needed, then run the interactive menu.                                            |
| `make analyze-c`        | Run Clang static analysis for C sources and write `.plist` reports under `dist/analyzer/`. |
| `make clean`            | Remove the executable and analyzer reports under `dist/analyzer/`.                         |
| `make check-doc-params` | List documented C functions that lack `@param` tags; exit unsuccessfully if any are found. |
| `make format-c`         | Format the executable's listed C sources and headers in place; requires `clang-format`.    |
| `make format-c-check`   | Check that same formatting without changing files.                                         |

`make run` is the normal command for demonstrating the program. Use `make` when you only need a fresh executable, and `make clean && make` to force a complete rebuild. The Makefile does not install the executable globally; run it from the repository with `./compression-demo` after building.

## Development

### Local servers

Start the repository's Docs site and open it in your browser:

```sh
pnpm run docs
```

The site runs on port `3010`. The compression program itself runs in the terminal with `make run`; it is not a web server.

### Checks

| Command                   | Purpose                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------- |
| `pnpm run build`          | Build the static Docs site under `dist/docs`.                                                     |
| `pnpm run hygiene`        | Run configured checks, including the C build and parameter-tag validation.                        |
| `pnpm run format`         | Format the README and editable Docs Markdown in place; the verbatim assessment brief is excluded. |
| `pnpm run format:c`       | Run `make format-c`.                                                                              |
| `pnpm run format:c:check` | Run `make format-c-check`.                                                                        |
| `pnpm test`               | Check the native-tool wrapper's argument, status, and missing-tool handling.                      |
| `pnpm run docs:doxygen`   | Generate the C API reference under `dist/doxygen`; requires Doxygen.                              |

Install `clang-format` only when using the C formatting commands.

The C program is a coursework project. Its login stores plaintext credentials and its fixed-key XOR stream cipher is educational only; neither provides production security. `TCMP` is not a standard archive format.

## Repo

### Structure

- `src/c/main/`: command-line menu and application entry point.
- `src/c/compression/`: file and media transformations.
- `src/c/encryption/`: archive encryption.
- `src/c/login/`: local account flow.
- `docs/`: project documentation.

### Documentation

Keep project documentation aligned with the implementation and state educational constraints where they affect safe use. Record consequential architecture decisions as concise, source-controlled project memory with context, rationale, trade-offs, and expected consequences.

## License

Repository files are licensed under [MIT](LICENSE), subject to third-party rights in sample assets.
