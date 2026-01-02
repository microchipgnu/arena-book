# Arena EPUB Builder

Generate beautiful EPUB 3 ebooks from Are.na channels with customizable templates.

## Features

- **Template System**: Choose from multiple book styles (ATTENTION!, Digest, or create your own)
- Fetch blocks from multiple Are.na channels
- Render to valid EPUB 3 format with embedded images
- Per-channel organization with table of contents
- Caching for fast rebuilds
- Optional EPUBCheck validation

## Requirements

- [Bun](https://bun.sh/) runtime
- (Optional) [EPUBCheck](https://github.com/w3c/epubcheck) for validation

## Installation

```bash
bun install
```

## Quick Start

```bash
# Build with the digest template (default)
bun run apps/arena-builder/src/cli.ts build \
  --title "My Are.na Digest" \
  --channels my-channel,another-channel

# Build with the ATTENTION! template
bun run apps/arena-builder/src/cli.ts build \
  --template attention \
  --title "Visual Essays" \
  --channels arena-influences

# List available templates
bun run apps/arena-builder/src/cli.ts templates
```

## Templates

### Digest (default)

A clean, readable format where each channel becomes a chapter. Best for:
- Monthly digests
- Reading lists
- Research collections

### ATTENTION!

An editorial, image-dominant style inspired by visual essays. Features:
- Role-based text classification (captions, annotations, quotes, etc.)
- Image-dominant spreads with minimal text
- Archival, neutral aesthetic

## CLI Options

| Option | Short | Description | Default |
|--------|-------|-------------|---------|
| `--template` | `-t` | Template to use | `digest` |
| `--title` | | Book title | *required* |
| `--subtitle` | | Book subtitle | |
| `--channels` | `-c` | Comma-separated channel slugs | *required* |
| `--out` | `-o` | Output directory | `./editions/{template}` |
| `--language` | `-l` | Language code | `en` |
| `--month` | `-m` | Month for digest (YYYY-MM format) | |
| `--no-cache` | | Disable caching | `false` |
| `--cache-dir` | | Cache directory | `./cache` |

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
│   └── arena-builder/          # Unified CLI application
├── packages/
│   ├── template-core/          # Template interface & types
│   ├── templates/
│   │   ├── attention/          # ATTENTION! template
│   │   └── digest/             # Digest template
│   ├── book-builder/           # Core pipeline & EPUB assembly
│   ├── shared/                 # Shared types
│   ├── arena-client/           # Are.na API client
│   ├── normalizer/             # Block normalization
│   ├── assets/                 # Image downloading
│   ├── validator/              # EPUBCheck integration
│   └── publisher/              # Output writing
├── editions/                   # Built EPUBs
└── cache/                      # API/asset cache
```

## Creating Custom Templates

Templates implement the `Template` interface from `@arena-epub/template-core`:

```typescript
import type { Template, TemplateContext, BookContent, RenderedPage } from "@arena-epub/template-core";

export const myTemplate: Template = {
  name: "my-template",
  description: "My custom template",
  
  compose(context, options) {
    // Transform blocks into book structure
    return { title: options.title, sections: [...], ... };
  },
  
  render(content, context, options) {
    // Render to XHTML pages
    return pages;
  },
  
  getStyles(options) {
    // Return CSS
    return `body { ... }`;
  }
};
```

## Output

Each build creates an EPUB file in the output directory:
- `{title}.epub` - The EPUB file

## Validation

Install EPUBCheck for automatic validation:

```bash
brew install epubcheck
```

The builder will automatically validate EPUBs if EPUBCheck is available.

## License

MIT
