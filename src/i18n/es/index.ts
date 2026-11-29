// Textos en español, partidos por área. Mantén las mismas claves en src/i18n/en/.
import { common, language } from '@/i18n/es/common';
import { landing } from '@/i18n/es/landing';
import { admin } from '@/i18n/es/admin';
import { auth } from '@/i18n/es/auth';
import { player } from '@/i18n/es/player';
import { showcase } from '@/i18n/es/showcase';
import { statistics } from '@/i18n/es/statistics';
import { tournaments } from '@/i18n/es/tournaments';

export const es = {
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
