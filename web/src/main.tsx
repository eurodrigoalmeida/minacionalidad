import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { AppProvider } from './store';
import App from './App';
import { Legal } from './Legal';
import { paginaDaRota } from './legal';
import { vigiarVersao } from './versao';

vigiarVersao();

// Páginas públicas das lojas (privacidade, termos, suporte, excluir conta) abrem por endereço próprio
const legal = paginaDaRota(window.location.pathname);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      {legal ? <Legal pagina={legal} /> : <App />}
    </AppProvider>
  </StrictMode>,
);
