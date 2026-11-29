import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Link2 } from 'lucide-react';
import { loadPublicProfile, type PublicProfile } from '@/data/publicProfileRepository';
import { profileCommanders, profileStatistics } from '@/domain/publicProfile';
import { StatisticsLedger } from '@/features/player/PlayerStatisticsPage';
import { StatisticsSkeleton } from '@/components/feedback/Skeleton';
import { ColorPips } from '@/components/decks/ColorPips';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/button';
import { showToast, ToastViewport } from '@/components/ui/toast';
import { publicAppUrl } from '@/lib/publicUrl';
import { useAuth } from '@/state/AuthContext';

/**
 * Perfil público de un jugador (/u/:apodo): sus estadísticas de torneos públicos y sus
 * comandantes. Solo existe si el jugador lo hizo público desde su perfil.
 */
export function PublicProfilePage() {
  const { nickname = '' } = useParams();
  const { t } = useTranslation();
  const [profile, setProfile] = useState<PublicProfile>();
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing'>('loading');

  useEffect(() => {
    let active = true;
    void loadPublicProfile(nickname)
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setStatus(data ? 'ready' : 'missing');
      })
      .catch(() => {
        if (active) setStatus('missing');
      });
    return () => {
      active = false;
    };
  }, [nickname]);

  // Como la vista pública de un torneo: página propia, sin encabezado ni barra de la app.
  if (status === 'missing' || (status === 'ready' && !profile))
    return (
      <main className="public-scoreboard public-scoreboard--status">
        <div className="app-empty-state">
          <span aria-hidden>?</span>
          <p>{t('app.publicProfile.missing')}</p>
        </div>
      </main>
    );
  return (
    <main className="public-scoreboard">
      <div className="public-scoreboard__wrap">
        {profile ? (
          <PublicProfileView profile={profile} />
        ) : (
          <StatisticsSkeleton label={t('app.common.loading')} count={7} />
        )}
      </div>
      <ToastViewport />
    </main>
  );
}

/** El perfil ya cargado; exportado también para el muestrario. */
export function PublicProfileView({ profile }: { profile: PublicProfile }) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const since = new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }).format(
    new Date(profile.memberSince),
  );
  const commanders = profileCommanders(profile.history);
  const copyLink = async () => {
    const link = publicAppUrl(`/u/${encodeURIComponent(profile.nickname)}`);
    try {
      await navigator.clipboard.writeText(link);
      showToast(t('app.publicProfile.linkCopied'));
    } catch {
      showToast(t('app.publicProfile.copyFailed', { link }), true);
    }
  };

  return (
    <div className="player-statistics public-profile">
      <Link to={user ? '/dashboard' : '/'} className="public-scoreboard__back">
        <ArrowLeft size={16} aria-hidden />
        {t(user ? 'app.public.back' : 'app.public.goHome')}
      </Link>
      <header className="public-scoreboard__masthead public-profile__masthead">
        <p>{t('app.publicProfile.eyebrow')}</p>
        <div className="public-profile__identity">
          <Avatar
            name={profile.nickname}
            src={profile.avatarUrl}
            className="public-profile__avatar"
          />
          <div>
            <h1>{profile.nickname}</h1>
            <span>{t('app.publicProfile.since', { date: since })}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            className="app-button app-button--secondary"
            onClick={() => void copyLink()}
          >
            <Link2 size={16} aria-hidden />
            {t('app.publicProfile.copyLink')}
          </Button>
        </div>
      </header>

      <StatisticsLedger
        voice="public"
        statistics={profileStatistics(profile.history)}
        history={profile.history}
        recent={profile.recent}
        winTimes={profile.winTimes}
        winMethods={profile.winMethods}
      />

      {commanders.length > 0 && (
        <section className="player-history" aria-labelledby="public-profile-commanders">
          <h2 id="public-profile-commanders">{t('app.publicProfile.commanders')}</h2>
          <ol>
            {commanders.map((commander) => (
              <li key={commander.name}>
                <div className="player-history__row">
                  <span className="player-history__position organizer-statistics__art">
                    {commander.image ? (
                      <img src={commander.image} alt="" loading="lazy" />
                    ) : (
                      <ColorPips colors={commander.colors} />
                    )}
                  </span>
                  <span className="player-history__name">
                    <strong>{commander.name}</strong>
                    <small>
                      {commander.image && <ColorPips colors={commander.colors} />}
                      {t('app.publicProfile.tournamentsUnit', { count: commander.tournaments })}
                    </small>
                  </span>
                  <span className="player-history__record" aria-label={t('app.common.outcome')}>
                    <span className="is-win">
                      {commander.wins}
                      {t('app.playerStatistics.outcome.win')}
                    </span>
                    <span className="is-draw">
                      {commander.draws}
                      {t('app.playerStatistics.outcome.draw')}
                    </span>
                    <span className="is-loss">
                      {commander.losses}
                      {t('app.playerStatistics.outcome.loss')}
                    </span>
                  </span>
                  <span className="player-history__points">
                    <strong>
                      {commander.winRate === undefined ? '—' : `${commander.winRate}%`}
                    </strong>
                    <small>{t('app.common.winRate')}</small>
                  </span>
                  <span aria-hidden="true" />
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
