# Are.na Monthly EPUB Builder

Generate beautiful EPUB 3 ebooks from Are.na channels.

## Features

- Fetch blocks from multiple Are.na channels
- Filter by date range (monthly), last N blocks, or all blocks
- Render to valid EPUB 3 format with embedded images
- Per-channel chapters with table of contents
- Caching for fast rebuilds
- Optional EPUBCheck validation

## Requirements

- [Bun](https://bun.sh/) runtime
- (Optional) [EPUBCheck](https://github.com/w3c/epubcheck) for validation

## Installation

```bash
bun install
```

## Usage

```bash
bun run apps/monthly-builder/src/cli.ts build \
  --month 2026-01 \
  --channels my-channel,another-channel \
  --mode month-range \
  --language en \
  --out ./editions/2026-01
```

### Options

| Option | Short | Description | Default |
|--------|-------|-------------|---------|
| `--month` | `-m` | Month to build (YYYY-MM format) | *required* |
| `--channels` | `-c` | Comma-separated channel slugs | *required* |
| `--mode` | | Selection mode: `month-range`, `last-n`, `all` | `month-range` |
| `--language` | `-l` | Language code | `en` |
| `--out` | `-o` | Output directory | `./editions/YYYY-MM` |
| `--no-cache` | | Disable caching | `false` |
| `--cache-dir` | | Cache directory | `./cache` |

### Selection Modes

- **month-range**: Only include blocks created within the specified month
- **last-n**: Include the last 50 blocks from each channel
- **all**: Include all blocks from each channel

## Private Channels

To access private channels, set your Are.na API token:

```bash
export ARENA_TOKEN=your_token_here
```

Get your token from [Are.na API settings](https://dev.are.na/oauth/applications).

## Project Structure

```
arena-digest-monthly/
├── apps/
│   └── monthly-builder/     # CLI application
├── packages/
│   ├── shared/              # Shared types
│   ├── arena-client/        # Are.na API client
│   ├── normalizer/          # Block normalization
│   ├── renderer/            # XHTML rendering
│   ├── assets/              # Image downloading
│   ├── book-builder/        # EPUB generation (epubook)
│   ├── validator/           # EPUBCheck integration
│   └── publisher/           # Output writing
├── editions/                # Built EPUBs
└── cache/                   # API/asset cache
```

## Output

Each build creates:

- `arena-YYYY-MM.epub` - The EPUB file
- `edition.json` - Build manifest for reproducibility
- `build.log` - Build log

## Validation

Install EPUBCheck for automatic validation:

```bash
brew install epubcheck
```

The builder will automatically validate EPUBs if EPUBCheck is available.

## License

MIT
