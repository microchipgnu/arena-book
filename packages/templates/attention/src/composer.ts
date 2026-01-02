/**
 * Spread Composer
 *
 * Composes Are.na blocks into ATTENTION!-style spreads.
 * Groups images with classified text fragments.
 */

import type { BlockModel, ImageRef } from "@arena-epub/shared";
import type {
  TextFragment,
  TextRole,
  Spread,
  SpreadLayout,
  SpreadImage,
  AttentionSection,
  ClassificationContext,
} from "./types.ts";
import { classifyTextRole } from "./classify.ts";
import { countWords, validateFragment } from "./constraints.ts";

let fragmentIdCounter = 0;
let spreadIdCounter = 0;

function generateFragmentId(): string {
  return `frag-${++fragmentIdCounter}`;
}

function generateSpreadId(): string {
  return `spread-${++spreadIdCounter}`;
}

/**
 * Reset ID counters (useful for testing)
 */
export function resetIdCounters(): void {
  fragmentIdCounter = 0;
  spreadIdCounter = 0;
}

/**
 * Convert a text block into a classified TextFragment
 */
export function blockToFragment(
  block: BlockModel,
  context: ClassificationContext
): TextFragment | null {
  let text = "";

  if (block.kind === "text" && block.html) {
    text = block.html.replace(/<[^>]*>/g, "").trim();
  } else if (block.kind === "link") {
    text = block.title || block.description || "";
  } else if (block.description) {
    text = block.description;
  }

  if (!text || text.length === 0) {
    return null;
  }

  const classification = classifyTextRole(text, context);

  const fragment: TextFragment = {
    id: generateFragmentId(),
    role: classification.role,
    body: text,
    wordCount: countWords(text),
    source: block.sourceUrl,
  };

  const validation = validateFragment(fragment);
  if (!validation.valid) {
    console.warn(
      `[composer] Fragment exceeds limit: ${fragment.role} (${fragment.wordCount} words)`
    );
  }

  return fragment;
}

/**
 * Check if a block has an image
 */
export function blockHasImage(block: BlockModel): boolean {
  return block.image !== undefined && block.image !== null;
}

/**
 * Convert any block with an image into a SpreadImage
 */
export function blockToSpreadImage(block: BlockModel): SpreadImage | null {
  if (!block.image) {
    return null;
  }

  const display = block.kind === "link" ? "CONTAINED" : "FULL_BLEED";

  return {
    id: block.id,
    image: block.image,
    display,
  };
}

/**
 * Determine the best layout for a group of blocks
 */
function determineLayout(
  images: SpreadImage[],
  fragments: TextFragment[]
): SpreadLayout {
  const hasImages = images.length > 0;
  const hasText = fragments.length > 0;

  if (hasImages && !hasText) {
    return "IMAGE_DOMINANT";
  }

  if (hasImages && hasText) {
    const totalWords = fragments.reduce((sum, f) => sum + f.wordCount, 0);
    if (totalWords < 50) {
      return "IMAGE_DOMINANT";
    }
    return "IMAGE_DOMINANT";
  }

  if (!hasImages && hasText) {
    if (fragments.length >= 2) {
      return "TENSION";
    }
    return "TEXT_DENSE";
  }

  return "IMAGE_DOMINANT";
}

/**
 * Create a spread from a group of blocks
 */
function createSpread(
  images: SpreadImage[],
  fragments: TextFragment[],
  order: number
): Spread {
  const layout = determineLayout(images, fragments);

  if (images.length > 0 && fragments.length > 0) {
    const primaryImage = images[0];
    if (primaryImage) {
      for (const fragment of fragments) {
        if (!fragment.binding) {
          fragment.binding = {
            type: "PROXIMITY",
            targetId: primaryImage.id,
          };
        }
      }
    }
  }

  return {
    id: generateSpreadId(),
    layout,
    images,
    fragments,
    order,
  };
}

/**
 * Compose blocks into spreads using ATTENTION! principles
 */
export function composeSpreads(blocks: BlockModel[]): Spread[] {
  const spreads: Spread[] = [];
  let currentImages: SpreadImage[] = [];
  let currentFragments: TextFragment[] = [];
  let spreadOrder = 0;

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (!block) continue;

    const prevBlock = blocks[i - 1];
    const nextBlock = blocks[i + 1];

    const context: ClassificationContext = {
      hasAdjacentImage:
        prevBlock?.kind === "image" || nextBlock?.kind === "image",
      isFirstInChannel: i === 0,
      previousBlockKind: prevBlock?.kind,
      nextBlockKind: nextBlock?.kind,
    };

    if (block.kind === "image") {
      if (currentImages.length > 0 || currentFragments.length > 0) {
        spreads.push(createSpread(currentImages, currentFragments, spreadOrder++));
        currentImages = [];
        currentFragments = [];
      }

      const spreadImage = blockToSpreadImage(block);
      if (spreadImage) {
        currentImages.push(spreadImage);

        if (nextBlock && (nextBlock.kind === "text" || nextBlock.kind === "link")) {
          continue;
        }

        spreads.push(createSpread(currentImages, currentFragments, spreadOrder++));
        currentImages = [];
        currentFragments = [];
      }
    } else if (block.kind === "link" && blockHasImage(block)) {
      if (currentImages.length > 0 || currentFragments.length > 0) {
        spreads.push(createSpread(currentImages, currentFragments, spreadOrder++));
        currentImages = [];
        currentFragments = [];
      }

      const spreadImage = blockToSpreadImage(block);
      if (spreadImage) {
        currentImages.push(spreadImage);

        const fragment = blockToFragment(block, context);
        if (fragment) {
          fragment.role = "CAPTION";
          currentFragments.push(fragment);
        }

        spreads.push(createSpread(currentImages, currentFragments, spreadOrder++));
        currentImages = [];
        currentFragments = [];
      }
    } else if (block.kind === "text" || block.kind === "link") {
      const fragment = blockToFragment(block, context);
      if (fragment) {
        currentFragments.push(fragment);

        if (currentImages.length > 0) {
          spreads.push(createSpread(currentImages, currentFragments, spreadOrder++));
          currentImages = [];
          currentFragments = [];
        } else if (currentFragments.length >= 2) {
          spreads.push(createSpread(currentImages, currentFragments, spreadOrder++));
          currentImages = [];
          currentFragments = [];
        }
      }
    }
  }

  if (currentImages.length > 0 || currentFragments.length > 0) {
    spreads.push(createSpread(currentImages, currentFragments, spreadOrder++));
  }

  return spreads;
}

/**
 * Compose blocks into a section with spreads
 */
export function composeSection(
  title: string,
  blocks: BlockModel[],
  introduction?: string
): AttentionSection {
  const spreads = composeSpreads(blocks);

  let introFragment: TextFragment | undefined;
  if (introduction) {
    introFragment = {
      id: generateFragmentId(),
      role: "MANIFESTO",
      body: introduction,
      wordCount: countWords(introduction),
    };
  }

  return {
    id: `section-${title.toLowerCase().replace(/\s+/g, "-")}`,
    title,
    introduction: introFragment,
    spreads,
  };
}

