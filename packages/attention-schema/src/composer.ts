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
  Section,
  ClassificationContext,
  FragmentBinding,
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
  // Extract text content
  let text = "";

  if (block.kind === "text" && block.html) {
    // Strip HTML tags for word counting and classification
    text = block.html.replace(/<[^>]*>/g, "").trim();
  } else if (block.kind === "link") {
    // Use title or description for links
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

  // Validate and potentially truncate
  const validation = validateFragment(fragment);
  if (!validation.valid) {
    // Log warning but still include with truncation note
    console.warn(
      `[composer] Fragment exceeds limit: ${fragment.role} (${fragment.wordCount} words)`
    );
  }

  return fragment;
}

/**
 * Check if a block has an image (works for image blocks and link blocks with previews)
 */
export function blockHasImage(block: BlockModel): boolean {
  return block.image !== undefined && block.image !== null;
}

/**
 * Convert any block with an image into a SpreadImage
 * Works for image blocks and link blocks with preview images
 */
export function blockToSpreadImage(block: BlockModel): SpreadImage | null {
  if (!block.image) {
    return null;
  }

  // For link blocks, use CONTAINED display instead of FULL_BLEED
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
    // If text is short (captions/annotations), image dominant
    const totalWords = fragments.reduce((sum, f) => sum + f.wordCount, 0);
    if (totalWords < 50) {
      return "IMAGE_DOMINANT";
    }
    return "IMAGE_DOMINANT"; // Still image-led even with more text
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

  // Bind text fragments to images if both exist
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
 * Compose blocks into spreads using ATTENTION! principles:
 * - One dominant image per spread
 * - Text serves as signal/annotation, not content
 * - Visual hierarchy over linear flow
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

    // Handle pure image blocks
    if (block.kind === "image") {
      // If we have accumulated content, create a spread first
      if (currentImages.length > 0 || currentFragments.length > 0) {
        spreads.push(createSpread(currentImages, currentFragments, spreadOrder++));
        currentImages = [];
        currentFragments = [];
      }

      const spreadImage = blockToSpreadImage(block);
      if (spreadImage) {
        currentImages.push(spreadImage);

        // Check if next block is text (caption/annotation)
        if (nextBlock && (nextBlock.kind === "text" || nextBlock.kind === "link")) {
          // Continue to next iteration to add the text
          continue;
        }

        // Single image spread
        spreads.push(createSpread(currentImages, currentFragments, spreadOrder++));
        currentImages = [];
        currentFragments = [];
      }
    } else if (block.kind === "link" && blockHasImage(block)) {
      // Link blocks with preview images: create spread with image + title as caption
      if (currentImages.length > 0 || currentFragments.length > 0) {
        spreads.push(createSpread(currentImages, currentFragments, spreadOrder++));
        currentImages = [];
        currentFragments = [];
      }

      const spreadImage = blockToSpreadImage(block);
      if (spreadImage) {
        currentImages.push(spreadImage);

        // Add title as caption fragment
        const fragment = blockToFragment(block, context);
        if (fragment) {
          // Override role to CAPTION for link titles with images
          fragment.role = "CAPTION";
          currentFragments.push(fragment);
        }

        // Create spread with image + caption
        spreads.push(createSpread(currentImages, currentFragments, spreadOrder++));
        currentImages = [];
        currentFragments = [];
      }
    } else if (block.kind === "text" || block.kind === "link") {
      // Text blocks or link blocks without images
      const fragment = blockToFragment(block, context);
      if (fragment) {
        currentFragments.push(fragment);

        // If we have an image + text pair, create spread
        if (currentImages.length > 0) {
          spreads.push(createSpread(currentImages, currentFragments, spreadOrder++));
          currentImages = [];
          currentFragments = [];
        } else if (currentFragments.length >= 2) {
          // Create tension spread with multiple texts
          spreads.push(createSpread(currentImages, currentFragments, spreadOrder++));
          currentImages = [];
          currentFragments = [];
        }
      }
    }
  }

  // Flush remaining content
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
): Section {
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

