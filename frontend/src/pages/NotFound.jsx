import { Link } from 'react-router-dom';
import PageHead from '../components/Layout/PageHead';
import { usePageMeta } from '../context/contexts';
import { unlistedMeta } from '../lib/seo';

const NotFound = () => {
  usePageMeta(unlistedMeta('Page not found'));
  return (
    <>
      <PageHead title="Nothing at this address" />
      <div className="wrap page">
        <p className="empty">The page may have moved. <Link to="/applications">See every project</Link></p>
      </div>
    </>
  );
};

export default NotFound;
