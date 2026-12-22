import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import './styles/landlord.css';
import './styles/app.css';
import AppRoutes from './routes/AppRoutes';
import { AuthProvider } from './features/auth/AuthContext';
import { LanguageProvider } from './features/i18n/LanguageContext';

// Keep light mode consistently applied
document.documentElement.dataset.theme = 'light';
document.documentElement.classList.remove('dark');
document.documentElement.classList.add('light');

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false, // a 4xx error will not get better by repeating it
      refetchOnWindowFocus: false,
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <AuthProvider>
            <AppRoutes />
            <Toaster position="top-center" toastOptions={{ duration: 3500 }} />
          </AuthProvider>
        </LanguageProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </StrictMode>
);
