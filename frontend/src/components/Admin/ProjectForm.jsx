import { useState } from 'react';
import { useForm } from 'react-hook-form';
import RecordForm from './RecordForm';
import { Checkbox, Field } from './Field';
import ProjectImage from '../Projects/ProjectImage';
import { usePortfolio } from '../../context/contexts';
import { applicationsAPI } from '../../config/api';

const ProjectForm = ({ project, onDone, onDeleted = onDone, onClose }) => {
  const { skills, statuses, refresh } = usePortfolio();
  const [repositories, setRepositories] = useState(project?.repository_urls ?? []);
  const [skillKeys, setSkillKeys] = useState(() => new Set(project?.skill_keys));
  const [skillSearch, setSkillSearch] = useState('');
  const form = useForm({
    defaultValues: {
      title: project?.title ?? '',
      description: project?.description ?? '',
      publish_date: project?.publish_date ?? '',
      support_status_key: project?.support_status_key ?? '',
      deployed_url: project?.deployed_url ?? '',
      image_filename: project?.image_filename ?? '',
      is_featured: project?.is_featured ?? false,
    },
  });
  const { register, watch, formState: { errors } } = form;
  const image = watch('image_filename');

  const toPayload = (values) => ({
    ...values,
    ...(project && { application_key: project.application_key }),
    support_status_key: Number(values.support_status_key),
    repository_urls: repositories.map((url) => url.trim()).filter(Boolean),
    skill_keys: [...skillKeys],
  });

  const save = async (payload) => {
    await (project ? applicationsAPI.update(payload) : applicationsAPI.create(payload));
    await refresh();
    onDone();
  };

  const remove = async () => {
    await applicationsAPI.delete({ application_key: project.application_key });
    await refresh();
    onDeleted();
  };

  const toggleSkill = (key) => {
    const next = new Set(skillKeys);
    if (!next.delete(key)) next.add(key);
    setSkillKeys(next);
  };

  const visibleSkills = skills.filter((skill) =>
    skill.skill.toLowerCase().includes(skillSearch.trim().toLowerCase()),
  );

  return (
    <RecordForm noun="project" name={project?.title} form={form} toPayload={toPayload} onSave={save} onDelete={remove} onClose={onClose}>
      <Field label="Title" error={errors.title?.message}>
        {(props) => <input type="text" {...props} {...register('title', { required: 'Give the project a title.' })} />}
      </Field>
      <Field label="Description">
        {(props) => <textarea rows="5" {...props} {...register('description')} />}
      </Field>
      <div className="field-pair">
        <Field label="Published" error={errors.publish_date?.message}>
          {(props) => <input type="date" {...props} {...register('publish_date', { required: 'Choose a date.' })} />}
        </Field>
        <Field label="Support status" error={errors.support_status_key?.message}>
          {(props) => (
            <select {...props} {...register('support_status_key', { required: 'Choose a status.' })}>
              <option value="">Choose one</option>
              {statuses.map((status) => (
                <option key={status.support_status_key} value={status.support_status_key}>{status.support_status}</option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <Field label="Link to the app">
        {(props) => <input type="url" placeholder="https://example.com" {...props} {...register('deployed_url')} />}
      </Field>
      <Field label="Screenshot" hint="A file name in the thumbnails bucket, or a full URL. 600 by 360 fits best.">
        {(props) => <input type="text" placeholder="my-app.png" {...props} {...register('image_filename')} />}
      </Field>
      {image && <div className="image-preview"><ProjectImage project={{ title: 'No image at that address', image_filename: image }} /></div>}
      <Checkbox label="Featured" {...register('is_featured')} />

      <fieldset>
        <legend>Repositories</legend>
        {repositories.map((url, i) => (
          <div key={i} className="repository-input">
            <input
              type="url"
              value={url}
              aria-label={`Repository ${i + 1}`}
              placeholder="https://github.com/you/repo"
              onChange={(event) => setRepositories(repositories.map((old, j) => (j === i ? event.target.value : old)))}
            />
            <button type="button" className="text-button" onClick={() => setRepositories(repositories.filter((_, j) => j !== i))}>
              Remove<span className="sr-only"> repository {i + 1}</span>
            </button>
          </div>
        ))}
        <button type="button" className="btn btn-small" onClick={() => setRepositories([...repositories, ''])}>Add repository</button>
      </fieldset>

      <fieldset>
        <legend>Skills ({skillKeys.size} chosen)</legend>
        <input
          type="search"
          value={skillSearch}
          onChange={(event) => setSkillSearch(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }}
          placeholder="Find a skill"
          aria-label="Find a skill"
        />
        <div className="skill-picker">
          {visibleSkills.map((skill) => (
            <Checkbox
              key={skill.skill_key}
              label={skill.skill}
              checked={skillKeys.has(skill.skill_key)}
              onChange={() => toggleSkill(skill.skill_key)}
            />
          ))}
        </div>
      </fieldset>
    </RecordForm>
  );
};

export default ProjectForm;
