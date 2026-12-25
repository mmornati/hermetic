const browser = ['window', 'document', 'matchMedia', 'innerWidth', 'innerHeight', 'devicePixelRatio', 'addEventListener', 'requestAnimationFrame', 'performance', 'setTimeout', 'clearTimeout', 'sessionStorage', 'localStorage', 'URL', 'URLSearchParams', 'location', 'history', 'navigator', 'fetch', 'Option', 'console', 'AbortController', 'Worker', 'self', 'crypto', 'TextEncoder', 'TextDecoder', 'indexedDB', 'globalThis', 'WebSocket', 'setInterval', 'clearInterval'];
const node = ['process', 'console', 'URL', 'setTimeout', 'setInterval', 'clearInterval'];
const globals = names => Object.fromEntries(names.map(n => [n, 'readonly']));
const rules = { 'no-undef': 'error', 'no-unused-vars': 'error', 'no-const-assign': 'error', 'no-dupe-keys': 'error', 'no-redeclare': 'error', 'no-import-assign': 'error' };
export default [
  { ignores: ['node_modules/', 'engine/vendor/', 'dist/', 'shots/'] },
  { files: ['engine/**/*.js', 'episodes/**/*.js', 'assets/*.js'], languageOptions: { globals: globals(browser) }, rules },
  { files: ['server/**/*.js'], languageOptions: { globals: globals([...node, 'crypto', 'Response', 'WebSocketPair', 'WebSocketRequestResponsePair']) }, rules },
  { files: ['tests/**/*.js', 'tools/**/*.js', '*.js'], languageOptions: { globals: globals([...node, 'window', 'document', 'fetch', 'addEventListener', 'localStorage', 'sessionStorage', 'indexedDB', 'TextDecoder', 'crypto', 'Buffer', 'G', 'WebSocket']) }, rules }
];
