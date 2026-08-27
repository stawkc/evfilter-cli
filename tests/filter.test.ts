import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFilters,
  chunkWindows,
  encodeJsonl,
  normalizeAddress,
  normalizeTopic,
  parseBlockWindow,
} from '../src/filter.ts';

test('parses inclusive block windows', () => {
  assert.deepEqual(parseBlockWindow('18000000-18001000'), {
    fromBlock: 18000000,
    toBlock: 18001000,
  });
});

test('parses a single block', () => {
  assert.deepEqual(parseBlockWindow('42'), { fromBlock: 42, toBlock: 42 });
});

test('rejects reversed windows', () => {
  assert.throws(() => parseBlockWindow('20-10'), /reversed/);
});

test('rejects malformed windows', () => {
  assert.throws(() => parseBlockWindow('abc'), /invalid block window/);
});

test('splits windows without gaps', () => {
  assert.deepEqual(chunkWindows({ fromBlock: 10, toBlock: 14 }, 2), [
    { fromBlock: 10, toBlock: 11 },
    { fromBlock: 12, toBlock: 13 },
    { fromBlock: 14, toBlock: 14 },
  ]);
});

test('rejects zero chunk size', () => {
  assert.throws(() => chunkWindows({ fromBlock: 1, toBlock: 2 }, 0), /positive integer/);
});

test('normalizes short topics', () => {
  assert.equal(
    normalizeTopic('0xDD'),
    '0xdd00000000000000000000000000000000000000000000000000000000000000',
  );
});

test('rejects non-hex topics', () => {
  assert.throws(() => normalizeTopic('0xzz'), /invalid topic/);
});

test('normalizes addresses', () => {
  assert.equal(
    normalizeAddress('0xAABBCCDDEEFF00112233445566778899AABBCCDD'),
    '0xaabbccddeeff00112233445566778899aabbccdd',
  );
});

test('builds chunked filters', () => {
  assert.deepEqual(
    buildFilters({ fromBlock: 255, toBlock: 257 }, { chunkSize: 2, topics: ['0xdd'] }),
    [
      {
        fromBlock: '0xff',
        toBlock: '0x100',
        topics: [['0xdd00000000000000000000000000000000000000000000000000000000000000']],
      },
      {
        fromBlock: '0x101',
        toBlock: '0x101',
        topics: [['0xdd00000000000000000000000000000000000000000000000000000000000000']],
      },
    ],
  );
});

test('omits empty topic lists', () => {
  assert.deepEqual(buildFilters({ fromBlock: 1, toBlock: 1 }), [
    { fromBlock: '0x1', toBlock: '0x1' },
  ]);
});

test('encodes JSONL with a trailing newline', () => {
  const output = encodeJsonl([{ fromBlock: '0x1', toBlock: '0x2' }]);
  assert.equal(output, JSON.stringify({ fromBlock: '0x1', toBlock: '0x2' }) + String.fromCharCode(10));
});
