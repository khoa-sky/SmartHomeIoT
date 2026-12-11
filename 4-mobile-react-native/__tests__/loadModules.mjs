import { readFile } from 'node:fs/promises';

async function importSource(relativePath) {
  const source = await readFile(new URL(relativePath, import.meta.url), 'utf8');
  return import(
    `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
  );
}

export function loadServerUrl() {
  return importSource('../src/services/serverUrl.js');
}

export function loadEventDedup() {
  return importSource('../src/services/eventDedup.js');
}

export async function loadMobileApi(nativeModules = {}, { platform = 'android', dev = true } = {}) {
  const source = await readFile(
    new URL('../src/services/mobileApi.js', import.meta.url),
    'utf8'
  );
  const serverUrl = await readFile(
    new URL('../src/services/serverUrl.js', import.meta.url),
    'utf8'
  );
  const serverUrlSpecifier = `data:text/javascript;base64,${Buffer.from(serverUrl).toString('base64')}`;
  const patched = source
    .replace(
      "import { NativeModules, Platform } from 'react-native';",
      `const NativeModules = ${JSON.stringify(nativeModules)};
       const Platform = { OS: ${JSON.stringify(platform)} };
       const __DEV__ = ${dev};`
    )
    .replace("from './serverUrl';", `from '${serverUrlSpecifier}';`);
  return import(
    `data:text/javascript;base64,${Buffer.from(patched).toString('base64')}`
  );
}
