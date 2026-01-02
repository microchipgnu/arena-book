import type {
  ArenaAPI,
  BlockModel,
  BlockKind,
  ChannelRef,
} from "@arena-epub/shared";

/**
 * Map Are.na block class to our BlockKind
 */
function mapBlockClass(arenaClass: ArenaAPI.Block["class"]): BlockKind {
  switch (arenaClass) {
    case "Text":
      return "text";
    case "Image":
      return "image";
    case "Link":
      return "link";
    case "Attachment":
      return "attachment";
    case "Channel":
      return "channel";
    case "Media":
      // Media blocks (like YouTube embeds) are treated as links
      return "link";
    default:
      // Fallback for unknown types
      return "text";
  }
}

/**
 * Get the Are.na block URL
 */
function getBlockUrl(blockId: number): string {
  return `https://www.are.na/block/${blockId}`;
}

/**
 * Normalize a single Are.na block to our BlockModel
 */
export function normalizeBlock(
  block: ArenaAPI.Block,
  channel: ChannelRef
): BlockModel {
  const kind = mapBlockClass(block.class);
  const baseModel: BlockModel = {
    id: String(block.id),
    kind,
    title: block.title ?? undefined,
    createdAt: block.created_at,
    sourceUrl: getBlockUrl(block.id),
    channel,
  };

  switch (kind) {
    case "text":
      return {
        ...baseModel,
        html: block.content_html ?? block.content ?? undefined,
        description: block.description ?? undefined,
      };

    case "image":
      return {
        ...baseModel,
        image: block.image
          ? {
              url: block.image.original.url,
              caption:
                block.title ??
                block.description ??
                block.image.filename ??
                undefined,
            }
          : undefined,
        description: block.description ?? undefined,
      };

    case "link":
      return {
        ...baseModel,
        linkUrl: block.source?.url ?? undefined,
        html: block.content_html ?? undefined,
        description: block.description_html ?? block.description ?? undefined,
      };

    case "attachment":
      return {
        ...baseModel,
        attachment: block.attachment
          ? {
              url: block.attachment.url,
              mime: block.attachment.content_type ?? undefined,
              filename: block.attachment.file_name ?? undefined,
            }
          : undefined,
        description: block.description ?? undefined,
      };

    case "channel":
      // Channel blocks are references to other channels
      return {
        ...baseModel,
        html: block.content_html ?? undefined,
        description: block.description ?? undefined,
      };

    default:
      return baseModel;
  }
}

/**
 * Normalize an array of Are.na blocks
 */
export function normalizeBlocks(
  blocks: ArenaAPI.Block[],
  channel: ChannelRef
): BlockModel[] {
  return blocks.map((block) => normalizeBlock(block, channel));
}

/**
 * Create a ChannelRef from an Are.na Channel
 */
export function createChannelRef(channel: ArenaAPI.Channel): ChannelRef {
  return {
    id: String(channel.id),
    slug: channel.slug,
    title: channel.title,
  };
}

