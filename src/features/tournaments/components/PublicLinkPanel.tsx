import { Link } from 'react-router-dom';
import { Copy, ExternalLink, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { showToast } from '@/components/ui/toast';
import { ShareButton } from '@/components/ui/ShareButton';
import { field, primary } from '@/components/ui/classes';
import { publicAppUrl } from '@/lib/publicUrl';
import i18n from '@/i18n';

/** Enlace de la vista pública para copiarlo, abrirlo o compartirlo (con vista previa al pegarlo). */
export function PublicLinkPanel({
  name,
  publicSlug,
  className = '',
}: {
  name: string;
  publicSlug: string;
  className?: string;
}) {
  const path = `/t/${publicSlug}`;
  const url = publicAppUrl(path);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      showToast(i18n.t('app.common.linkCopied'));
    } catch {
      showToast(i18n.t('app.common.copyLinkFailed', { link: url }), true);
    }
  };
  return (
    <section
      className={`notice-board ${className}`.trim()}
      aria-labelledby="tournament-public-link-title"
    >
      <header>
        <span>
          <Eye size={16} aria-hidden />
        </span>
        <div>
          <h2 id="tournament-public-link-title">{i18n.t('app.tournament.publicView')}</h2>
          <p>{i18n.t('app.tournament.publicLinkDescription')}</p>
        </div>
      </header>
      <div className="public-link">
        <input
          readOnly
          value={url}
          aria-label={i18n.t('app.tournament.publicLinkLabel')}
          className={field}
          onFocus={(event) => event.currentTarget.select()}
        />
        <Button
          type="button"
          variant="outline"
          className="app-button app-button--secondary"
          onClick={() => void copy()}
        >
          <Copy size={16} aria-hidden />
          {i18n.t('app.common.copy')}
        </Button>
        <Link
          className="app-button app-button--secondary"
          to={path}
          target="_blank"
          rel="noreferrer"
        >
          <Eye size={16} aria-hidden />
          {i18n.t('app.tournament.publicView')}
          <ExternalLink size={14} aria-hidden />
        </Link>
        <ShareButton url={url} title={name} className={primary} />
      </div>
    </section>
  );
}
