// Textos en inglés, partidos por área. Mantén las mismas claves en src/i18n/es/.
import { common, language } from '@/i18n/en/common';
import { landing } from '@/i18n/en/landing';
import { admin } from '@/i18n/en/admin';
import { auth } from '@/i18n/en/auth';
import { player } from '@/i18n/en/player';
import { showcase } from '@/i18n/en/showcase';
import { statistics } from '@/i18n/en/statistics';
import { tournaments } from '@/i18n/en/tournaments';

export const en = {
  language,
  landing,
  app: {
    ...common,
    ...auth,
    ...tournaments,
    ...statistics,
    ...player,
    ...admin,
    ...showcase,
  },
};
