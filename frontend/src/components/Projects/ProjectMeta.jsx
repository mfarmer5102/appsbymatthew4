import { FaArrowUpRightFromSquare, FaBitbucket, FaCodeBranch, FaGithub } from 'react-icons/fa6';
import { describeRepository, liveUrl } from '../../lib/projects';

export const Status = ({ name }) => (
  <span className="status" data-status={String(name ?? '').toLowerCase()}>{name || 'Unknown'}</span>
);

export const LiveLink = ({ project, className = 'btn btn-primary' }) => {
  const url = liveUrl(project);
  if (!url) return null;
  return (
    <a className={className} href={url} target="_blank" rel="noopener noreferrer">
      Open the app <FaArrowUpRightFromSquare aria-hidden="true" />
    </a>
  );
};

const HOST_ICONS = { 'github.com': FaGithub, 'bitbucket.org': FaBitbucket };

export const RepositoryLinks = ({ urls = [] }) => (
  <ul className="repo-list">
    {urls.map((url) => {
      const { host, name } = describeRepository(url);
      const Icon = HOST_ICONS[host] ?? FaCodeBranch;
      return (
        <li key={url}>
          <a href={url} target="_blank" rel="noopener noreferrer">
            <Icon aria-hidden="true" /> {name}
          </a>
        </li>
      );
    })}
  </ul>
);
