import loader from '@monaco-editor/loader';

const DEFAULT_MONACO_VS_PATH = '/monaco/min/vs';
let currentLoaderConfig: MonacoLoaderConfig | null = null;
let currentLoaderConfigSignature = '';

/**
 * Monaco 编辑器的 loader 配置类型
 * 与 @monaco-editor/loader 的 loader.config 参数一致
 */
export interface MonacoLoaderConfig {
  /** 自定义 vs 资源路径，指向 monaco-editor 的 min/vs 目录 */
  paths?: {
    vs?: string;
  };
  /** 国际化语言，例如 'zh-cn' */
  'vs/nls'?: {
    availableLanguages?: Record<string, string>;
  };
  [key: string]: any;
}

export type MonacoInstance = Awaited<ReturnType<typeof loader.init>>;

function normalizeMonacoLoaderConfig(config?: MonacoLoaderConfig): MonacoLoaderConfig {
  const fallbackVs = currentLoaderConfig?.paths?.vs || DEFAULT_MONACO_VS_PATH;
  return {
    ...config,
    paths: {
      vs: config?.paths?.vs || fallbackVs,
      ...config?.paths
    }
  };
}

function getLoaderConfigSignature(config: MonacoLoaderConfig): string | null {
  try {
    return JSON.stringify(config);
  } catch {
    return null;
  }
}

function applyMonacoLoaderConfig(config?: MonacoLoaderConfig): MonacoLoaderConfig {
  const normalizedConfig = normalizeMonacoLoaderConfig(config);
  const nextSignature = getLoaderConfigSignature(normalizedConfig);

  if (nextSignature === null || nextSignature !== currentLoaderConfigSignature) {
    loader.config(normalizedConfig);
    currentLoaderConfig = normalizedConfig;
    currentLoaderConfigSignature = nextSignature ?? '';
  }

  return normalizedConfig;
}

/**
 * 配置 Monaco 编辑器的 CDN 地址
 *
 * 默认使用本地 `/monaco/min/vs`，可按环境切换到自己的静态资源或 CDN。
 * 建议在应用入口处（如 main.tsx / app.tsx）提前调用，确保在编辑器挂载前生效。
 *
 * @example
 * // 使用自定义 CDN（指向 monaco-editor 的 min/vs 目录）
 * configMonacoCDN('https://your-cdn.com/monaco-editor/0.56.0/min/vs');
 *
 * @example
 * // 使用完整 loader 配置
 * configMonacoLoader({
 *   paths: { vs: 'https://your-cdn.com/monaco-editor/0.56.0/min/vs' },
 * });
 */
export function configMonacoCDN(vsPath: string): void {
  applyMonacoLoaderConfig({ paths: { vs: vsPath } });
}

/**
 * 使用完整的 loader 配置项来配置 Monaco 编辑器
 * 适合需要同时配置多个选项（如 CDN + 国际化）的场景
 *
 * @example
 * configMonacoLoader({
 *   paths: { vs: 'https://your-cdn.com/monaco-editor/0.56.0/min/vs' },
 *   'vs/nls': { availableLanguages: { '*': 'zh-cn' } },
 * });
 */
export function configMonacoLoader(config: MonacoLoaderConfig): void {
  applyMonacoLoaderConfig(config);
}

export function ensureMonacoLoaderConfig(config?: MonacoLoaderConfig): MonacoLoaderConfig {
  if (!config && currentLoaderConfig) {
    return currentLoaderConfig;
  }
  return applyMonacoLoaderConfig(config);
}
