import assert from 'node:assert/strict';
import test from 'node:test';
import { createSharedResource } from '../src/utils/sharedResource';

test('shared resource deduplicates concurrent requests and notifies subscribers', async () => {
  const resource = createSharedResource<number>('test', 0);
  let notifications = 0;
  let loaderCalls = 0;
  let resolveRequest: ((value: number) => void) | undefined;
  const unsubscribe = resource.subscribe(() => {
    notifications += 1;
  });

  const first = resource.refresh(() => {
    loaderCalls += 1;
    return new Promise<number>((resolve) => {
      resolveRequest = resolve;
    });
  });
  const second = resource.refresh(() => {
    loaderCalls += 1;
    return Promise.resolve(2);
  });

  assert.equal(first, second);
  assert.equal(loaderCalls, 1);
  resolveRequest?.(1);
  assert.equal(await first, 1);
  assert.equal(resource.getSnapshot(), 1);
  assert.equal(notifications, 1);

  unsubscribe();
  resource.set(2);
  assert.equal(notifications, 1);
});

test('shared resource retries after a failed request', async () => {
  const resource = createSharedResource<string>('test');
  await assert.rejects(resource.refresh(() => Promise.reject(new Error('failed'))));
  assert.equal(await resource.refresh(() => Promise.resolve('recovered')), 'recovered');
  assert.equal(resource.getSnapshot(), 'recovered');
});
