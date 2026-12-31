import { usePortfolio } from '../../context/contexts';

/** What a page shows until the portfolio has loaded, or if it never does. */
const LoadState = () => {
  const { loadStatus, retry } = usePortfolio();

  if (loadStatus === 'error') {
    return (
      <div className="empty" role="alert">
        <p>The projects could not be loaded. The server may be waking up.</p>
        <button type="button" className="btn btn-primary" onClick={retry}>Try again</button>
      </div>
    );
  }
  return <p className="empty loading" role="status">Loading</p>;
};

export default LoadState;
