import { I18N_CORE } from './i18nCore';
import { I18N_MORE } from './i18nMore';
import type { Translation } from './i18nTypes';
import type { LangCode } from './langMeta';

export type { LangCode, LangMeta } from './langMeta';
export { LANG_OPTIONS, LANG_CODES, getLangMeta, isValidLangCode } from './langMeta';
export type { GuideItem, LinkFlagId, RuleId, Translation } from './i18nTypes';

export const TRANSLATIONS: Record<LangCode, Translation> = {
  ...I18N_CORE,
  ...I18N_MORE,
};
