import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/inter/wght.css';
import './styles.css';
import { App } from './App';
import { PageScrollbar } from './components/PageScrollbar';
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
    <PageScrollbar />
  </BrowserRouter>,
);
