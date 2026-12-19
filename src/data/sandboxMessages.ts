import type { LangCode } from './langMeta';
import { SANDBOX_CORE, type SandboxCategory, type SandboxItem } from './sandboxCore';
import { SANDBOX_MORE } from './sandboxMore';

export type { SandboxCategory, SandboxItem };

export const SANDBOX_MESSAGES: Record<LangCode, SandboxItem[]> = {
  ...SANDBOX_CORE,
  ...SANDBOX_MORE,
};

export function pickRandomSandboxMessage(lang: LangCode, excludeId?: string): SandboxItem {
  const pool = SANDBOX_MESSAGES[lang] ?? SANDBOX_MESSAGES.en;
  const candidates = excludeId ? pool.filter((item) => item.id !== excludeId) : pool;
  const list = candidates.length > 0 ? candidates : pool;
  return list[Math.floor(Math.random() * list.length)];
}
