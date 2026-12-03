import { ar } from './ar';
import { en } from './en';

export const dict = { ar, en };
export type Lang = keyof typeof dict;
export const t = (lang: Lang) => dict[lang];