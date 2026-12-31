import { useState } from 'react';
import { imageUrl } from '../../lib/projects';

const ProjectImage = ({ project, alt = '', eager = false }) => {
  const src = imageUrl(project.image_filename);
  const [failedSrc, setFailedSrc] = useState(null);

  if (!src || failedSrc === src) {
    return <div className="shot shot-missing" role={alt ? 'img' : undefined} aria-label={alt || undefined}>{project.title}</div>;
  }
  return (
    <img
      className="shot"
      src={src}
      alt={alt}
      width="600"
      height="360"
      loading={eager ? 'eager' : 'lazy'}
      draggable="false"
      onError={() => setFailedSrc(src)}
    />
  );
};

export default ProjectImage;
