export type BlockWindow = {
  fromBlock: number;
  toBlock: number;
};

export type LogFilter = {
  fromBlock: string;
  toBlock: string;
  address?: string;
  topics?: string[][];
};

export type BuildOptions = {
  chunkSize?: number;
  address?: string;
  topics?: string[];
};

const TOPIC_PATTERN = /^0x[0-9a-fA-F]{1,64}$/;
const ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;
const BLOCK_WINDOW_PATTERN = /^([0-9]+)(?:-([0-9]+))?$/;
const NEWLINE = String.fromCharCode(10);

export function parseBlockWindow(input: string): BlockWindow {
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    throw new Error('block window is empty');
  }

  const match = BLOCK_WINDOW_PATTERN.exec(trimmed);
  if (match === null) {
    throw new Error(`invalid block window: ${input}`);
  }

  const fromBlock = Number(match[1]);
  const toBlock = match[2] === undefined ? fromBlock : Number(match[2]);
  if (!Number.isSafeInteger(fromBlock) || !Number.isSafeInteger(toBlock)) {
    throw new Error(`block window is out of range: ${input}`);
  }
  if (fromBlock < 0 || toBlock < 0) {
    throw new Error(`block numbers must be non-negative: ${input}`);
  }
  if (toBlock < fromBlock) {
    throw new Error(`block window is reversed: ${input}`);
  }

  return { fromBlock, toBlock };
}

export function normalizeTopic(topic: string): string {
  const trimmed = topic.trim().toLowerCase();
  if (!TOPIC_PATTERN.test(trimmed)) {
    throw new Error(`invalid topic: ${topic}`);
  }
  const body = trimmed.slice(2).padEnd(64, '0');
  return `0x${body}`;
}

export function normalizeAddress(address: string): string {
  const trimmed = address.trim().toLowerCase();
  if (!ADDRESS_PATTERN.test(trimmed)) {
    throw new Error(`invalid address: ${address}`);
  }
  return trimmed;
}

export function chunkWindows(window: BlockWindow, chunkSize = 1000): BlockWindow[] {
  if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
    throw new Error('chunk size must be a positive integer');
  }

  const chunks: BlockWindow[] = [];
  for (let start = window.fromBlock; start <= window.toBlock; start += chunkSize) {
    const end = Math.min(start + chunkSize - 1, window.toBlock);
    chunks.push({ fromBlock: start, toBlock: end });
  }
  return chunks;
}

export function buildFilters(window: BlockWindow, options: BuildOptions = {}): LogFilter[] {
  const normalizedTopics = (options.topics ?? []).map(normalizeTopic);
  const address = options.address === undefined ? undefined : normalizeAddress(options.address);
  const chunks = chunkWindows(window, options.chunkSize ?? 1000);

  return chunks.map((chunk) => {
    const filter: LogFilter = {
      fromBlock: toQuantity(chunk.fromBlock),
      toBlock: toQuantity(chunk.toBlock),
    };
    if (address !== undefined) {
      filter.address = address;
    }
    if (normalizedTopics.length > 0) {
      filter.topics = [normalizedTopics];
    }
    return filter;
  });
}

export function encodeJsonl(filters: LogFilter[]): string {
  if (filters.length === 0) {
    return '';
  }
  return `${filters.map((filter) => JSON.stringify(filter)).join(NEWLINE)}${NEWLINE}`;
}

function toQuantity(block: number): string {
  return `0x${block.toString(16)}`;
}
