import { useForm } from 'react-hook-form';
import RecordForm from './RecordForm';
import { Checkbox, Field } from './Field';
import { usePortfolio } from '../../context/contexts';
import { skillsAPI } from '../../config/api';

const SkillForm = ({ skill, onClose }) => {
  const { skillTypes, refresh } = usePortfolio();
  const form = useForm({
    defaultValues: {
      skill: skill?.skill ?? '',
      skill_type_key: skill?.skill_type_key ?? '',
      is_proficient: skill?.is_proficient ?? false,
      // Matches what the API assumes for a new skill.
      is_visible_in_app_details: skill?.is_visible_in_app_details ?? true,
      is_hidden: skill?.is_hidden ?? false,
      provide_disclaimer: skill?.provide_disclaimer ?? false,
    },
  });
  const { register, formState: { errors } } = form;

  const toPayload = (values) => ({
    ...values,
    ...(skill && { skill_key: skill.skill_key }),
    skill_type_key: Number(values.skill_type_key),
  });

  const save = async (payload) => {
    await (skill ? skillsAPI.update(payload) : skillsAPI.create(payload));
    await refresh();
    onClose();
  };

  const remove = async () => {
    await skillsAPI.delete({ skill_key: skill.skill_key });
    await refresh();
    onClose();
  };

  return (
    <RecordForm noun="skill" name={skill?.skill} form={form} toPayload={toPayload} onSave={save} onDelete={remove} onClose={onClose}>
      <Field label="Name" error={errors.skill?.message}>
        {(props) => <input type="text" {...props} {...register('skill', { required: 'Give the skill a name.' })} />}
      </Field>
      <Field label="Type" error={errors.skill_type_key?.message}>
        {(props) => (
          <select {...props} {...register('skill_type_key', { required: 'Choose a type.' })}>
            <option value="">Choose one</option>
            {skillTypes.map((type) => (
              <option key={type.skill_type_key} value={type.skill_type_key}>{type.skill_type}</option>
            ))}
          </select>
        )}
      </Field>
      <Checkbox label="Proficient" {...register('is_proficient')} />
      <Checkbox label="Show on project pages" {...register('is_visible_in_app_details')} />
      <Checkbox label="Hidden" hint="Left off the public skills page. Projects that use it still list it." {...register('is_hidden')} />
      <Checkbox label="Needs a disclaimer" hint="Marks the skill as needing a caveat." {...register('provide_disclaimer')} />
    </RecordForm>
  );
};

export default SkillForm;
