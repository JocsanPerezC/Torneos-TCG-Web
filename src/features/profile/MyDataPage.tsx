import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Printer } from 'lucide-react';
import { loadMyData, type MyData } from '@/data/accountExportRepository';
import { useAuth } from '@/state/AuthContext';
import { ColorPips } from '@/components/decks/ColorPips';
import { Button } from '@/components/ui/button';

/**
 * "Mis datos" (/mis-datos, desde Configuración): todo lo que la app guarda de la cuenta, en una
 * página para leer y guardar como PDF con la impresión del navegador.
 */
export function MyDataPage() {
  const { t } = useTranslation();
  const { configured, loading, user, isPlayer } = useAuth();
  const [data, setData] = useState<MyData>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void loadMyData({ id: user.id, email: user.email }, isPlayer)
      .then((loaded) => {
        if (active) setData(loaded);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [user, isPlayer]);

  if (configured && !loading && !user) return <Navigate to="/login" replace />;
  return (
    <main className="my-data">
      <div className="my-data__toolbar">
        <Link to="/configuracion" className="public-scoreboard__back">
          <ArrowLeft size={16} aria-hidden />
          {t('app.myData.back')}
        </Link>
        <Button
          type="button"
          className="app-button app-button--primary"
          disabled={!data}
          onClick={() => window.print()}
        >
          <Printer size={16} aria-hidden />
          {t('app.myData.print')}
        </Button>
      </div>
      {failed || !configured ? (
        <p role="alert" className="app-inline-error">
          {t('app.myData.failed')}
        </p>
      ) : data ? (
        <MyDataDocument data={data} />
      ) : (
        <div className="app-loading-note">
          <i />
          <span>{t('app.common.loading')}</span>
        </div>
      )}
    </main>
  );
}

/** El documento ya cargado; exportado también para el muestrario. */
export function MyDataDocument({ data }: { data: MyData }) {
  const { t, i18n } = useTranslation();
  const dateTime = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'long',
    timeStyle: 'short',
  });
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' });
  const formatDate = (value?: string, withTime = false) =>
    value ? (withTime ? dateTime : date).format(new Date(value)) : '—';
  const known = (group: string, value?: string) =>
    value ? t(`app.myData.values.${group}.${value}`, { defaultValue: value }) : '—';
  const { account } = data;
  const accountRows: Array<[string, string]> = [
    [t('app.myData.account.nickname'), account.nickname ?? '—'],
    [t('app.myData.account.name'), account.displayName ?? '—'],
    [t('app.myData.account.email'), account.email ?? '—'],
    [t('app.myData.account.role'), known('role', account.role)],
    [t('app.myData.account.signIn'), known('provider', account.authProvider)],
    [t('app.myData.account.createdAt'), formatDate(account.createdAt, true)],
    [t('app.myData.account.terms'), formatDate(account.termsAcceptedAt, true)],
    [t('app.myData.account.privacy'), formatDate(account.privacyAcceptedAt, true)],
    ...(account.profileVisibility
      ? ([
          [t('app.myData.account.publicProfile'), known('visibility', account.profileVisibility)],
        ] as Array<[string, string]>)
      : []),
  ];

  return (
    <article className="my-data__document">
      <header>
        <h1>{t('app.myData.title')}</h1>
        <p>{t('app.myData.generated', { date: formatDate(data.generatedAt, true) })}</p>
      </header>

      <section aria-labelledby="my-data-account">
        <h2 id="my-data-account">{t('app.myData.account.title')}</h2>
        <dl className="my-data__facts">
          {accountRows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="my-data-decks">
        <h2 id="my-data-decks">{t('app.myData.decks.title')}</h2>
        {data.decks.length ? (
          <div className="my-data__table">
            <table>
              <thead>
                <tr>
                  <th scope="col">{t('app.myData.decks.name')}</th>
                  <th scope="col">{t('app.myData.decks.commander')}</th>
                  <th scope="col">{t('app.myData.decks.link')}</th>
                </tr>
              </thead>
              <tbody>
                {data.decks.map((deck) => (
                  <tr key={deck.id}>
                    <td>{deck.name}</td>
                    <td>
                      <span className="my-data__commander">
                        {deck.colorIdentity && <ColorPips colors={deck.colorIdentity} />}
                        {deck.commanderName ?? '—'}
                      </span>
                    </td>
                    <td className="my-data__url">{deck.url}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="my-data__empty">{t('app.myData.decks.empty')}</p>
        )}
      </section>

      {data.playedTournaments && (
        <section aria-labelledby="my-data-played">
          <h2 id="my-data-played">{t('app.myData.played.title')}</h2>
          {data.playedTournaments.length ? (
            <div className="my-data__table">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t('app.myData.played.tournament')}</th>
                    <th scope="col">{t('app.myData.played.registeredAs')}</th>
                    <th scope="col">{t('app.myData.played.position')}</th>
                    <th scope="col">{t('app.myData.played.record')}</th>
                    <th scope="col">{t('app.common.points')}</th>
                    <th scope="col">{t('app.common.kills')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.playedTournaments.map((entry) => (
                    <tr key={entry.id}>
                      <td>
                        <strong>{entry.name}</strong>
                        <small>
                          {entry.format} · {formatDate(entry.createdAt)}
                        </small>
                      </td>
                      <td>
                        {entry.participantName ?? '—'}
                        {entry.deck?.commander && <small>{entry.deck.commander}</small>}
                      </td>
                      <td>
                        {entry.result?.roundsPlayed
                          ? t('app.myData.played.positionValue', {
                              position: entry.result.position,
                              count: entry.result.playerCount,
                            })
                          : '—'}
                        {entry.result && !entry.result.isFinal && (
                          <small>{t('app.myData.played.inProgress')}</small>
                        )}
                      </td>
                      <td>
                        {entry.result
                          ? t('app.myData.played.recordValue', {
                              wins: entry.result.wins,
                              draws: entry.result.draws,
                              losses: entry.result.losses,
                            })
                          : '—'}
                      </td>
                      <td>{entry.result?.points ?? '—'}</td>
                      <td>{entry.result?.kills ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="my-data__empty">{t('app.myData.played.empty')}</p>
          )}
        </section>
      )}

      {data.organizedTournaments && (
        <section aria-labelledby="my-data-organized">
          <h2 id="my-data-organized">{t('app.myData.organized.title')}</h2>
          {data.organizedTournaments.length ? (
            <div className="my-data__table">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t('app.myData.organized.tournament')}</th>
                    <th scope="col">{t('app.myData.organized.status')}</th>
                    <th scope="col">{t('app.myData.organized.players')}</th>
                    <th scope="col">{t('app.myData.organized.rounds')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.organizedTournaments.map((entry) => (
                    <tr key={entry.id}>
                      <td>
                        <strong>{entry.name}</strong>
                        <small>
                          {entry.format} · {formatDate(entry.createdAt)}
                        </small>
                      </td>
                      <td>{known('status', entry.status)}</td>
                      <td>{entry.players}</td>
                      <td>
                        {t('app.myData.organized.roundsValue', {
                          completed: entry.completedRounds,
                          planned: entry.plannedRounds,
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="my-data__empty">{t('app.myData.organized.empty')}</p>
          )}
        </section>
      )}

      <footer>{t('app.myData.footer')}</footer>
    </article>
  );
}
