import { useState } from 'react';
import PageHead from '../components/Layout/PageHead';
import LoadState from '../components/Layout/LoadState';
import NameForm from '../components/Admin/NameForm';
import { usePageMeta, usePortfolio } from '../context/contexts';
import { unlistedMeta } from '../lib/seo';

/** The admin page for a table of names: skill types and support statuses. */
const Lookups = ({ title, noun, source, nameField, keyField, usedBy, api }) => {
  usePageMeta(unlistedMeta(title));
  const portfolio = usePortfolio();
  const [editing, setEditing] = useState(null);
  const isReady = portfolio.status === 'ready';

  return (
    <>
      <PageHead
        title={title}
        action={isReady && (
          <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>Add {noun}</button>
        )}
      />
      <div className="wrap page">
        {!isReady ? <LoadState /> : (
          <ul className="lookup-list">
            {portfolio[source].map((record) => (
              <li key={record[keyField]}>
                <strong>{record[nameField]}</strong>
                <span>
                  {portfolio[usedBy].filter((item) => item[keyField] === record[keyField]).length} {usedBy}
                </span>
                <button type="button" className="text-button" onClick={() => setEditing(record)}>
                  Edit<span className="sr-only"> {record[nameField]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {editing && (
        <NameForm
          record={editing[keyField] ? editing : null}
          noun={noun}
          nameField={nameField}
          keyField={keyField}
          api={api}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
};

export default Lookups;
