/**
 * Portugiesisches Wörterbuch: deutscher Quelltext → portugiesische Übersetzung.
 * Brasilianisch geprägt (pt-BR), bedient über den Basis-Code auch Portugal.
 * Pro App-Bereich eine Datei; hier zusammengeführt. Fehlende Einträge fallen
 * über die Kette pt → es → en zurück (services/i18n.ts).
 */

import analytics from './analytics';
import badges from './badges';
import browse from './browse';
import browse2 from './browse2';
import chat from './chat';
import components from './components';
import crossover from './crossover';
import detail from './detail';
import gapsActivity from './gaps-activity';
import gapsDiscussions from './gaps-discussions';
import gapsErrors from './gaps-errors';
import gapsMisc from './gaps-misc';
import gapsPatchnotes from './gaps-patchnotes';
import gapsSharing from './gaps-sharing';
import gapsTotals from './gaps-totals';
import gapsWrapped from './gaps-wrapped';
import genres from './genres';
import guest from './guest';
import home from './home';
import manga from './manga';
import books from './books';
import misc from './misc';
import native from './native';
import onboarding from './onboarding';
import pets from './pets';
import settings from './settings';
import sharedLists from './shared-lists';
import tour from './tour';
import social from './social';
import watchplan from './watchplan';
import people from './people';
import interests from './interests';
import suggest from './suggest';

const pt: Record<string, string> = {
  ...analytics,
  ...badges,
  ...browse,
  ...browse2,
  ...chat,
  ...components,
  ...crossover,
  ...detail,
  ...gapsActivity,
  ...gapsDiscussions,
  ...gapsErrors,
  ...gapsMisc,
  ...gapsPatchnotes,
  ...gapsSharing,
  ...gapsTotals,
  ...gapsWrapped,
  ...genres,
  ...guest,
  ...home,
  ...manga,
  ...books,
  ...misc,
  ...native,
  ...onboarding,
  ...pets,
  ...settings,
  ...sharedLists,
  ...tour,
  ...social,
  ...watchplan,
  ...people,
  ...interests,
  ...suggest,
};

export default pt;
