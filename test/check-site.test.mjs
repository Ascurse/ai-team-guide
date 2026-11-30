import test from 'node:test';
import assert from 'node:assert/strict';
import { canaryHits } from '../scripts/lib/canary.mjs';

const TITLE = `Tom & Jerry's <"draft">`;

test('канарейка находится и в сыром, и в экранированном для XML виде', () => {
  assert.deepEqual(canaryHits(`<title>${TITLE}</title>`, [TITLE]), [TITLE]);
  assert.deepEqual(canaryHits('<title>Tom &amp; Jerry&apos;s &lt;&quot;draft&quot;&gt;</title>', [TITLE]), [TITLE]);
  assert.deepEqual(canaryHits('<title>Tom &amp; Jerry&#39;s &lt;&quot;draft&quot;&gt;</title>', [TITLE]), [TITLE]);
  // В тексте XML кавычки обычно не экранируют
  assert.deepEqual(canaryHits(`<title>Tom &amp; Jerry's &lt;"draft"&gt;</title>`, [TITLE]), [TITLE]);
  assert.deepEqual(canaryHits('<title>Обычная запись</title>', [TITLE]), []);
});
