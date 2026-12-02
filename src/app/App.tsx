import { BrowserRouter } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { TournamentProvider } from '@/state/TournamentContext';
import { AuthProvider } from '@/state/AuthContext';
import { FormLimits } from '@/app/FormLimits';
import { ScrollToTop } from '@/app/ScrollToTop';
import { ThemeSync } from '@/app/ThemeSync';
import { OfflineNotice } from '@/app/OfflineNotice';
import { AppRouter } from '@/app/AppRouter';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TournamentProvider>
          <FormLimits />
          <ScrollToTop />
          <ThemeSync />
          <OfflineNotice />
          <AppRouter />
        </TournamentProvider>
      </AuthProvider>
      <Analytics />
    </BrowserRouter>
  );
}
