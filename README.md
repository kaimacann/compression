# Compression

This repository combines assessment material with a practical guide to the C compression program. Canvas remains authoritative for assessment requirements, dates, and marking decisions.

## Overview

- Encrypt and compress ordinary files into lossless `TCMP` archives.
- Restore and decompress supported `TCMP` archives.
- Preserve or vectorize PNG, JPEG, and PDF files.
- Vectorization is lossy and tuned for simple, low-detail, single-ink sketches. Keep the original when fidelity matters.

Read the [Compression project documentation](https://kaimacann.netlify.app/compression-docs/compression/), including the [build and formats reference](docs/compression/build-and-formats.mdx).

## Get started

Install Node.js, pnpm 10.30.3, a C11 compiler available as `cc`, and Make. From the repository root, install the locked Docs dependencies and start the program:

```sh
pnpm install --frozen-lockfile
make run
```

`make run` builds `dist/bin/compression-demo`, then asks you to create or enter a local account before opening the menu. Command-line operations also require sign-in. Choose the menu's exit option or press `Ctrl+C` to stop.

## Usage

Ordinary files become lossless `TCMP` archives, which are encrypted. The restore option decrypts an archive for decompression while leaving the archive encrypted. `decompress` accepts only `TCMP` archives.

PNG, JPEG, and PDF inputs support unchanged output or Terra sketch vector output. These media paths do not use `TCMP` encryption. PDF mode attempts to rebuild a smaller PDF and exports SVG sidecars; image inputs produce SVG. Leave the output path blank to create a sibling file. Unchanged media keeps its extension; vectorized images use `.svg`, PDFs use `.pdf`, and byte archives use `.tcmp`.

## Makefile walkthrough

The Makefile builds one executable from the C source tree. `SOURCES` lists its translation units; `HEADERS` lists headers whose changes must trigger a rebuild. `$(CC)` is the compiler, `$(CPPFLAGS)` supplies preprocessor options, `$(CFLAGS)` selects C11 and warning flags, and `$(LDLIBS)` links the math library. Override them on the command line when needed, for example `make CC=clang` or `make CFLAGS='-std=c11 -Wall -Wextra -pedantic -g -O0'`.

| Command                 | Purpose                                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------- |
| `make`                  | Build `dist/bin/compression-demo`; this is the default target.                                      |
| `make run`              | Build if needed, then run the interactive menu.                                                     |
| `make analyze-c`        | Run Clang static analysis for C sources and write `.plist` reports under `dist/analyzer/`.          |
| `make clean`            | Remove the executable and analyzer reports under `dist/analyzer/` and `dist/cache/clang-analyzer/`. |
| `make check-doc-params` | List documented C functions that lack `@param` tags; exit unsuccessfully if any are found.          |
| `make format-c`         | Format the executable's listed C sources and headers in place; requires `clang-format`.             |
| `make format-c-check`   | Check that same formatting without changing files.                                                  |

`make run` is the normal command for demonstrating the program. Use `make` when you only need a fresh executable, and `make clean && make` to force a complete rebuild. The Makefile does not install the executable globally; run it from the repository with `./dist/bin/compression-demo` after building.

## Development

### Local servers

Start the repository's Docs site:

```sh
pnpm run docs
```

The site runs on port `3010`. The compression program itself runs in the terminal with `make run`; it is not a web server.

### Checks

| Command                   | Purpose                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| `pnpm run quality`        | Run configured checks on changed and untracked files.                                            |
| `pnpm run quality:all`    | Run the full configured quality scope, including C documentation parameters and formatting.      |
| `pnpm run hygiene`        | Run the configured Terra Hygiene checks directly.                                                |
| `pnpm run build`          | Build the C program and the static Docs site under `dist/docs`.                                  |
| `pnpm run test`           | Check the native-tool wrapper and run the C archive, codec, vector, and media regression suites. |
| `pnpm run verify`         | Run full Quality, build, and test commands.                                                      |
| `pnpm run format`         | Format the README and editable Docs Markdown; the verbatim assessment brief is excluded.         |
| `pnpm run format:c`       | Run `make format-c`.                                                                             |
| `pnpm run format:c:check` | Run `make format-c-check`.                                                                       |
| `pnpm run docs:doxygen`   | Generate the C API reference under `dist/doxygen`; requires Doxygen.                             |
| `pnpm run skills:prepare` | Prepare discovery files for repository-authored skills.                                          |
| `pnpm run skills:check`   | Check that generated skill discovery files match their sources.                                  |

Install `clang-format` only when using the C formatting commands.

## Repository structure

- `src/c/main/`: command-line menu and application entry point.
- `src/c/compression/`: file and media transformations.
- `src/c/encryption/`: archive encryption.
- `src/c/login/`: local account flow.
- `docs/`: assessment material and project documentation.

Read the [assessment material](docs/assessment/) and [compression guide](docs/compression/) for the full project context.

Keep project documentation aligned with the implementation and state educational constraints where they affect safe use. Record consequential architecture decisions as concise, source-controlled project memory with context, rationale, trade-offs, and expected consequences.

The C program is a coursework project. Its login stores plaintext credentials and its fixed-key XOR stream cipher is educational only; neither provides production security. `TCMP` is not a standard archive format.

## Contributing

Open a pull request against `development` and review the results of [`repository-check.yml`](.github/workflows/repository-check.yml) before merging. Keep unrelated changes out of the pull request.

## License

Repository files are licensed under [MIT](LICENSE), subject to third-party rights in sample assets.
