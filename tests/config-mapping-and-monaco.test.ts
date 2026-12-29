import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildNewFormItemPropsVer } from '@allahjs/utils';

const loaderCalls: any[] = [];
(globalThis as any).__monacoLoaderCalls = loaderCalls;

// father emits extensionless ESM imports; resolve local .js files and stub UI/loader peer imports for Node test
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'antd-mobile') {
      return {
        url: 'data:text/javascript,export const Toast = { show() {} };',
        shortCircuit: true
      };
    }
    if (specifier === '@monaco-editor/loader') {
      return {
        url: 'data:text/javascript,export default { config(cfg) { globalThis.__monacoLoaderCalls.push(cfg); }, init: async () => ({}) };',
        shortCircuit: true
      };
    }
    if (specifier.startsWith('.') && context.parentURL?.includes('/dist/')) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const candidate = path.resolve(parentDir, `${specifier}.js`);
      if (fs.existsSync(candidate)) {
        return { url: pathToFileURL(candidate).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  }
});

// Simulate minimal browser window global for AhAntdConfig / AhMobileConfig
const mockWindow: Record<string, any> = {};
(globalThis as any).window = mockWindow;

const { default: AhAntdConfig } = await import('../dist/ui/utils/AhAntdConfig.js');
const { default: AhMobileConfig } = await import('../dist/mobile/utils/AhMobileConfig.js');
const { configMonacoCDN, configMonacoLoader, ensureMonacoLoaderConfig } = await import(
  '../dist/edit/Monaco/configMonaco.js'
);

const makeRule = (event: string, fact: string, value: string) => ({
  event,
  all: [{ connect: 'start', fact, operator: 'eq', value, type: 'text' }]
});

test('AhAntdConfig fieldMap and transform resolve mapped fields without hardcoded legacy names', () => {
  // Initialize with generic custom field mappings and transforms
  AhAntdConfig.init({
    fieldMap: {
      fileId: 'altFileId',
      dbFileId: 'altDbId',
      dndKey: 'altKey',
      formRules: 'customRules'
    },
    transform: {
      transformFormColumns: cols => cols.map(col => ({ ...col, normalized: true })),
      transformFileObj: file => ({ ...file, tagged: true })
    }
  });

  // Mapped field reads
  assert.equal(AhAntdConfig.getFileId({ altFileId: 'f-1' }), 'f-1');
  assert.equal(AhAntdConfig.getFileId({ fileId: 'f-default' }), 'f-default');
  assert.equal(AhAntdConfig.getDbFileId({ altDbId: 'db-1', fileId: 'f-2' }), 'db-1');
  assert.equal(AhAntdConfig.getDndKey({ altKey: 'k-1' }), 'k-1');
  assert.equal(AhAntdConfig.getDndKey({ ahKey: 'k-default' }), 'k-default');

  // Form rules mapping & empty array safety
  const showRule = makeRule('show', 'mode', 'A');
  assert.deepEqual(AhAntdConfig.getFormRules({ customRules: [showRule] }), [showRule]);
  assert.deepEqual(AhAntdConfig.getFormRules({ customRules: [], ahRules: [] }), []);
  assert.deepEqual(AhAntdConfig.getFormRules({ customRules: [], ahRules: [showRule] }), [showRule]);

  // Empty rules passed to buildNewFormItemPropsVer must not hide the item
  const emptyRules = AhAntdConfig.getFormRules({ customRules: [] });
  assert.equal(
    buildNewFormItemPropsVer(
      { value: {} },
      { title: 'Group', ahRules: emptyRules.length > 0 ? emptyRules : undefined }
    ).show,
    true
  );

  // Transform hooks
  assert.deepEqual(AhAntdConfig.transformFormColumns([{ title: 'A' }]), [
    { title: 'A', normalized: true }
  ]);
  assert.deepEqual(AhAntdConfig.transformFileObj({ name: 'a.png' }), {
    name: 'a.png',
    tagged: true
  });
});

test('AhMobileConfig inherits AhAntdConfig fieldMap and allows local resolveFormRules override', () => {
  const customRule = makeRule('hide', 'flag', '1');
  AhMobileConfig.init({
    transform: {
      resolveFormRules: col => (Array.isArray(col.mobileRules) ? col.mobileRules : undefined)
    }
  });

  // Inherits fieldMap from AhAntdConfig
  assert.equal(AhMobileConfig.getFieldMap().formRules, 'customRules');
  assert.equal(AhMobileConfig.getFieldMap().dbFileId, 'altDbId');

  // Prefers local resolveFormRules, falls back to inherited fieldMap.formRules when empty
  assert.deepEqual(
    AhMobileConfig.getFormRules({ mobileRules: [customRule], customRules: [makeRule('show', 'flag', '1')] }),
    [customRule]
  );
  const fallbackRule = makeRule('show', 'flag', '2');
  assert.deepEqual(AhMobileConfig.getFormRules({ mobileRules: [], customRules: [fallbackRule] }), [
    fallbackRule
  ]);
  assert.deepEqual(AhMobileConfig.getFormRules({ mobileRules: [], customRules: [] }), []);
});

test('configMonaco defaults to local /monaco/min/vs, preserves cached vs path, and survives circular config', () => {
  // 1. Default local path
  const initial = ensureMonacoLoaderConfig();
  assert.equal(initial.paths?.vs, '/monaco/min/vs');

  // 2. Explicit CDN path is cached and reused by subsequent calls without paths.vs
  configMonacoCDN('/custom/monaco/min/vs');
  const cached = ensureMonacoLoaderConfig();
  assert.equal(cached.paths?.vs, '/custom/monaco/min/vs');

  configMonacoLoader({ 'vs/nls': { availableLanguages: { '*': 'zh-cn' } } });
  const merged = ensureMonacoLoaderConfig();
  assert.equal(merged.paths?.vs, '/custom/monaco/min/vs');
  assert.deepEqual(merged['vs/nls'], { availableLanguages: { '*': 'zh-cn' } });

  // 3. Unserializable / circular config must not throw and must re-apply loader.config
  const countBefore = loaderCalls.length;
  const circular: Record<string, any> = {};
  circular.self = circular;
  assert.doesNotThrow(() => configMonacoLoader({ extra: circular }));
  assert.equal(loaderCalls.length, countBefore + 1);
  assert.equal(loaderCalls.at(-1).paths?.vs, '/custom/monaco/min/vs');
});
