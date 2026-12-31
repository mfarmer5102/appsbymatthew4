/** The strip of sky every inner page opens with. */
const PageHead = ({ title, children, action }) => (
  <div className="page-head">
    <div className="page-head-clouds" aria-hidden="true" />
    <div className="wrap">
      <div>
        <h1>{title}</h1>
        {children}
      </div>
      {action}
    </div>
    <div className="page-head-ground" aria-hidden="true" />
  </div>
);

export default PageHead;
