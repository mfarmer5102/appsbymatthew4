import { useForm } from 'react-hook-form';
import RecordForm from './RecordForm';
import { Field } from './Field';
import { usePortfolio } from '../../context/contexts';

/** For the lookup tables, whose records are only a key and a name. */
const NameForm = ({ record, noun, nameField, keyField, api, onClose }) => {
  const { refresh } = usePortfolio();
  const form = useForm({ defaultValues: { name: record?.[nameField] ?? '' } });

  const save = async (payload) => {
    await (record ? api.update(payload) : api.create(payload));
    await refresh();
    onClose();
  };

  const remove = async () => {
    await api.delete({ [keyField]: record[keyField] });
    await refresh();
    onClose();
  };

  return (
    <RecordForm
      noun={noun}
      name={record?.[nameField]}
      form={form}
      toPayload={({ name }) => ({ [nameField]: name, ...(record && { [keyField]: record[keyField] }) })}
      onSave={save}
      onDelete={remove}
      onClose={onClose}
    >
      <Field label="Name" error={form.formState.errors.name?.message}>
        {(props) => <input type="text" {...props} {...form.register('name', { required: 'Enter a name.' })} />}
      </Field>
    </RecordForm>
  );
};

export default NameForm;
