# evfilter-cli

`evfilter-cli` turns a block window and a list of log topics into
`eth_getLogs` filter objects. It emits JSONL so the output can be piped
directly into an indexer or a batch RPC queue.

## What it does

- Parses inclusive block windows such as `18000000-18001000`.
- Splits long windows into fixed-size chunks with `--chunk`.
- Normalizes short topic hex strings to 32-byte topic values.
- Keeps `fromBlock` and `toBlock` as hex quantities in the output.
- Accepts an optional `--address` and validates its 20-byte shape.
- Writes one JSON object per line, with no wrapping array.

## Usage

```sh
node --experimental-strip-types src/cli.ts 18000000-18001000 --topic 0xdd --chunk 500
```

Example output:

```json
{"fromBlock":"0x112a880","toBlock":"0x112aa73","topics":[["0xdd00000000000000000000000000000000000000000000000000000000000000"]]}
```

Use `--out filters.jsonl` to write to a file instead of stdout.

## Edge cases

- Reversed or malformed windows fail with exit code `2`.
- Topics must be `0x` plus 1 to 64 hex characters.
- Short topics are right-padded with zeroes; this tool does not implement prefix matching.
- Empty topic lists produce filters without a `topics` field.
- Chunk size must be a positive integer.

## Tests

```sh
npm test
```

The suite uses `node:test` and covers window parsing, chunk boundaries,
topic normalization, address validation, and JSONL encoding.
