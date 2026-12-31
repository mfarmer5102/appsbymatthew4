import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import AdminBar from './AdminBar';
import ChatPanel from '../Chat/ChatPanel';
import { useSite } from '../../context/contexts';
import './Layout.css';

const Layout = ({ children }) => {
  const { pathname } = useLocation();
  const { isAdminMode } = useSite();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      {isAdminMode && <AdminBar />}
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
      <ChatPanel />
    </>
  );
};

export default Layout;
