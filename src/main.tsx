import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './components/NewYearGreeting.css';
import NoticePage from './components/NoticePage';
import { noticeLocation, noticePath } from './utils/noticeLinks';

const notice = noticeLocation(window.location);
if (notice && window.location.pathname === '/') {
  window.history.replaceState(null, '', noticePath(notice.id, notice.language));
}

if (!document.querySelector('[data-static-public-page]')) createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {notice ? <NoticePage id={notice.id} language={notice.language} /> : <App />}
  </StrictMode>,
);
