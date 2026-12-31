import { Link } from 'react-router-dom';
import { useSite } from '../../context/contexts';

const Footer = () => {
  const { openChat } = useSite();

  return (
    <footer className="site-footer">
      <div className="footer-hills" aria-hidden="true" />
      <div className="footer-soil">
        <div className="wrap">
          <span>© {new Date().getFullYear()} Matthew Farmer</span>
          <nav aria-label="Footer">
            <Link to="/applications">Projects</Link>
            <Link to="/skills">Skills</Link>
            <button type="button" onClick={() => openChat()}>Ask a question</button>
            <a href="https://github.com/mfarmer5102" target="_blank" rel="noopener noreferrer">GitHub</a>
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
