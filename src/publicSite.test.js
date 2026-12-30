import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { publicDefines } from '../vite.config.mjs';
import { findSecrets } from '../scripts/checkBuildForSecrets';
import { isValidSignageToken } from './utils/signageToken';
import { fetchImageList } from './utils/googleDriveImages';
import { pageDetailsWithoutToken } from './utils/ga';

const sha256 = (text) => createHash('sha256').update(text).digest('hex');

describe('values published with the site', () => {
  const env = {
    REACT_APP_GA_ID: 'G-TEST',
    REACT_APP_GOOGLE_DRIVE_API_KEY: 'drive-key-value',
    REACT_APP_SIGNAGE_TOKEN: 'signage-token-value',
    REACT_APP_GEMINI_API_KEY: 'gemini-key-value',
  };

  test('a production build gets public settings and the token hash, but no secrets', () => {
    const defines = publicDefines(env, 'build');
    const text = JSON.stringify(defines);
    expect(defines['process.env.REACT_APP_GA_ID']).toBe('"G-TEST"');
    expect(defines['process.env.SIGNAGE_TOKEN_SHA256']).toBe(`"${sha256('signage-token-value')}"`);
    expect(text).not.toMatch(/drive-key-value|signage-token-value|gemini-key-value/);
  });

  test('the build check reports a leaked secret without printing it', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'build-check-'));
    fs.writeFileSync(path.join(dir, 'ok.js'), 'const a = 1;');
    expect(findSecrets(dir, env)).toEqual([]);
    fs.writeFileSync(path.join(dir, 'bad.js'), 'const k = "drive-key-value";');
    const problems = findSecrets(dir, env);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('REACT_APP_GOOGLE_DRIVE_API_KEY');
    expect(problems[0]).not.toContain('drive-key-value');
    fs.rmSync(dir, { recursive: true });
  });
});

test('signage token is checked against its hash', async () => {
  expect(await isValidSignageToken('right', sha256('right'))).toBe(true);
  expect(await isValidSignageToken('wrong', sha256('right'))).toBe(false);
  expect(await isValidSignageToken(null, sha256('right'))).toBe(false);
});

test('signage token is removed from analytics page details', () => {
  expect(pageDetailsWithoutToken('https://x.test/signage?token=abc&theme=dark', 'https://x.test/signage?token=abc')).toEqual({
    page_location: 'https://x.test/signage?theme=dark',
    page_path: '/signage?theme=dark',
    page_referrer: 'https://x.test/signage',
  });
  expect(pageDetailsWithoutToken('https://x.test/products', '')).toEqual({});
});

test('image lists come from the generated files, not the Drive API', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => [{ id: 'a1', name: 'Bread.jpg', url: 'https://drive.google.com/thumbnail?id=a1&sz=w0' }],
  });
  const images = await fetchImageList('groceries-images.json');
  expect(fetchMock.mock.calls[0][0]).toBe('/api/groceries-images.json');
  expect(images[0].url).toBe('https://drive.google.com/thumbnail?id=a1&sz=w800');
  fetchMock.mockRestore();
});
