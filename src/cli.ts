import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { buildFilters, encodeJsonl, parseBlockWindow } from './filter.ts';

export type CliOptions = {
  window: string;
  topics: string[];
  address?: string;
  chunkSize: number;
  out?: string;
  help: boolean;
};

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { window: '', topics: [], chunkSize: 1000, help: false };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--help' || argument === '-h') {
      options.help = true;
      continue;
    }
    if (argument === '--topic') {
      options.topics.push(requireValue(argv, ++index, '--topic'));
      continue;
    }
    if (argument === '--address') {
      options.address = requireValue(argv, ++index, '--address');
      continue;
    }
    if (argument === '--chunk') {
      const value = requireValue(argv, ++index, '--chunk');
      const chunkSize = Number(value);
      if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
        throw new Error('--chunk must be a positive integer');
      }
      options.chunkSize = chunkSize;
      continue;
    }
    if (argument === '--out') {
      options.out = requireValue(argv, ++index, '--out');
      continue;
    }
    if (argument.startsWith('-')) {
      throw new Error(`unknown option: ${argument}`);
    }
    if (options.window.length > 0) {
      throw new Error(`unexpected argument: ${argument}`);
    }
    options.window = argument;
  }

  if (!options.help && options.window.length === 0) {
    throw new Error('block window is required');
  }
  return options;
}

export function main(argv: string[] = process.argv.slice(2)): number {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      process.stdout.write(usage());
      return 0;
    }
    const window = parseBlockWindow(options.window);
    const filters = buildFilters(window, {
      chunkSize: options.chunkSize,
      address: options.address,
      topics: options.topics,
    });
    const output = encodeJsonl(filters);
    if (options.out !== undefined) {
      writeFileSync(options.out, output, 'utf8');
    } else {
      process.stdout.write(output);
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`evfilter: ${message}${String.fromCharCode(10)}`);
    return 2;
  }
}

function requireValue(argv: string[], index: number, flag: string): string {
  const value = argv[index];
  if (value === undefined || value.startsWith('-')) {
    throw new Error(`${flag} needs a value`);
  }
  return value;
}

function usage(): string {
  return [
    'Usage: evfilter <from>-<to> [options]',
    '',
    'Options:',
    '  --topic <hex>      Repeatable topic filter',
    '  --address <hex>    Restrict logs to one contract address',
    '  --chunk <number>   Blocks per eth_getLogs request (default: 1000)',
    '  --out <path>       Write JSONL to a file instead of stdout',
    '  --help             Show this help',
    '',
  ].join(String.fromCharCode(10));
}

const entry = process.argv[1] === undefined ? '' : pathToFileURL(process.argv[1]).href;
if (import.meta.url === entry) {
  process.exitCode = main();
}
