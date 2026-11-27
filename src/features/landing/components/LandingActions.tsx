import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/state/AuthContext';

/**
 * Los dos caminos del landing con el mismo nombre en todas partes: organizar (modo prueba,
 * sin cuenta) o crear una cuenta, que es lo que permite unirse con código o QR.
 * Con sesión iniciada solo queda "Ir a mis torneos".
 */
export function LandingActions({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const size = compact ? 'default' : 'lg';

  if (!loading && user)
    return (
      <div className={`landing-actions ${className}`}>
        <Button asChild size={size}>
          <Link to="/dashboard">{t('landing.navigation.dashboard')}</Link>
        </Button>
      </div>
    );

  return (
    <div className={`landing-actions ${className}`}>
      <Button asChild size={size}>
        <Link to="/trial">
          {compact ? t('landing.navigation.organizeShort') : t('landing.navigation.organize')}
        </Link>
      </Button>
      <Button asChild variant="outline" size={size}>
        <Link to="/register">{t('landing.navigation.createAccount')}</Link>
      </Button>
    </div>
  );
}
