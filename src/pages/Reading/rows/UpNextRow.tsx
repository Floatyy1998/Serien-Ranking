import { Bookmarks } from '@mui/icons-material';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBooksList } from '../../../contexts/BooksListContext';
import { useMangaList } from '../../../contexts/MangaListContext';
import { useTheme } from '../../../contexts/ThemeContext';
import { coverAtSize } from '../../../lib/books/bookSearchMapping';
import { orderUpNext } from '../../../lib/books/upNextOrder';
import { PLACEHOLDER_SVG } from '../../../lib/image/posterPlaceholder';
import { mangaStand, volumesLabel } from '../../../lib/manga/progress';
import { t } from '../../../services/i18n';
import { bookPath } from '../../Books/helpers';
import { MangaPosterCard } from '../../Manga/components/MangaPosterCard';
import { MangaPosterRow } from '../../Manga/components/MangaPosterRow';

interface UpNextRowProps {
  showBooks: boolean;
  showManga: boolean;
}

/** Als Nächstes: erst die Fortsetzung deiner angefangenen Reihen, dann der übrige Stapel in Vormerk-Reihenfolge. */
export const UpNextRow = ({ showBooks, showManga }: UpNextRowProps) => {
  const { currentTheme } = useTheme();
  const navigate = useNavigate();
  const { bookList } = useBooksList();
  const { mangaList } = useMangaList();

  const entries = useMemo(
    () => orderUpNext(showBooks ? bookList : [], showManga ? mangaList : []).slice(0, 24),
    [bookList, mangaList, showBooks, showManga]
  );

  if (entries.length === 0) return null;

  return (
    <MangaPosterRow
      icon={<Bookmarks />}
      iconColor={currentTheme.accent}
      title={t('Als Nächstes')}
      onSeeAll={() => navigate('/reading/list')}
    >
      {entries.map((entry) => {
        if (entry.kind === 'book') {
          const { book } = entry;
          return (
            <MangaPosterCard
              key={`b-${book.id}`}
              title={book.title}
              poster={coverAtSize(book.cover, 'M') || PLACEHOLDER_SVG}
              badge={
                entry.continues && entry.volume !== undefined
                  ? t('Band {n}', { n: entry.volume })
                  : t('Buch')
              }
              meta={book.authors?.[0]}
              onClick={() => navigate(bookPath(book.id))}
            />
          );
        }
        const { manga } = entry;
        const { unit, total } = mangaStand(manga);
        return (
          <MangaPosterCard
            key={`m-${manga.anilistId}`}
            title={manga.title}
            poster={manga.poster}
            format={manga.format}
            countryOfOrigin={manga.countryOfOrigin}
            score={manga.averageScore ? (manga.averageScore / 10).toFixed(1) : undefined}
            meta={
              total > 0
                ? unit === 'volume'
                  ? volumesLabel(total)
                  : t('{n} Kapitel', { n: total })
                : manga.genres?.[0]
            }
            onClick={() => navigate(`/manga/${manga.anilistId}`)}
          />
        );
      })}
    </MangaPosterRow>
  );
};
