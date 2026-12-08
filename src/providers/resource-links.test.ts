import { expect, test } from 'bun:test';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * No provider hands back a `resource_link`.
 *
 * A client may treat a link in a tool result as a file to fetch, and ChatGPT
 * does: it stops to ask the owner whether it may "materialise" the link, then
 * reads the address and keeps what comes back as a file. Memory, tasks and
 * entities each linked the record a call had just written or found, so saving a
 * note asked for that approval every time (#247). Assets linked every row of a
 * listing, which made reading the index an approval to copy all of it (#277).
 *
 * Assets' `store` kept its link longest, on the argument that it hands back the
 * one file the owner just gave it. It was also the prompt owners went on
 * meeting: an agent reorganising memory or skills keeps a file beside the
 * entries it writes, the approval was followed by the same store a second time,
 * and what came back was the bytes the caller had just sent. A read is text or a
 * description of the file, so the link carried nothing `get` does not.
 *
 * A record or a file is named in the text by what its provider's `get` takes,
 * and stays a resource for a client that reads them. With nothing exempt, a
 * link anywhere in a provider fails this — including one on the wrong
 * capability of a provider that was allowed a link, which an allowance per file
 * could not see (#282).
 *
 * Read off the source rather than by calling every tool, because the failure is
 * a handler written the old way and there is no list of handlers to call.
 */

/** Reads links back out of results for the provider tests, and hands none back. */
const TEST_HARNESS = 'harness.ts';

test('no provider hands back a resource_link', async () => {
  const linking: string[] = [];

  for (const path of await readdir(import.meta.dir, { recursive: true })) {
    if (!path.endsWith('.ts') || path.endsWith('.test.ts') || path === TEST_HARNESS) continue;

    const source = await readFile(join(import.meta.dir, path), 'utf8');
    if (/type:\s*['"]resource_link['"]/.test(source)) linking.push(path);
  }

  expect(linking.sort()).toEqual([]);
});
