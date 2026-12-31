import { Link, NavLink } from 'react-router-dom';
import { FaMoon, FaSun } from 'react-icons/fa6';
import { useSite } from '../../context/contexts';
import logoImage from '../../assets/logo.png';

const Header = () => {
  const { theme, toggleTheme, hasAdminCode, isAdminMode, toggleAdminMode } = useSite();
  const isDark = theme === 'dark';

  return (
    <header className="site-header">
      <Link to="/" className="wordmark" aria-label="Apps by Matthew, home">
        <img src={logoImage} alt="" width="44" height="44" />
        <span>Apps by Matthew</span>
      </Link>
      <nav aria-label="Main">
        <NavLink to="/applications">Projects</NavLink>
        <NavLink to="/skills">Skills</NavLink>
      </nav>
      <div className="site-controls">
        {hasAdminCode && (
          <button type="button" className="admin-switch" aria-pressed={isAdminMode} onClick={toggleAdminMode}>
            Admin
          </button>
        )}
        <button
          type="button"
          className="icon-button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to day' : 'Switch to night'}
          title={isDark ? 'Switch to day' : 'Switch to night'}
        >
          {isDark ? <FaSun aria-hidden="true" /> : <FaMoon aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
};

export default Header;
