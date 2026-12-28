import { form } from '@packages/control';
import { field, group, oneOf, required, string, when } from '@packages/validator';
import { bindSubmit, renderErrors, setStatus, showState } from '../shared';

const schema = group({
  visibility: field(when(
    (_value, _data, context) => context.external.userRole === 'admin',
    oneOf(['public', 'private']),
    oneOf(['public']),
  )),
  approval: field(
    when(
      (_value, _data, context) => context.external.userRole === 'admin',
      [
        required('Admins must provide an approval code'),
        string.min(5, 'Approval code must be at least 5 characters long'),
      ],
    ),
    string(),
  ),
});

const role = document.querySelector<HTMLSelectElement>('#role')!;

const control = form({
  schema,
  initialValues: { visibility: 'public', approval: '' },
  context: { userRole: role.value },
  validateOnChange: true,
});

control.register(document.querySelector<HTMLSelectElement>('[name="visibility"]')!);
control.register(document.querySelector<HTMLInputElement>('[name="approval"]')!);
role.addEventListener('change', () => void control.setContext({ userRole: role.value }));

const status = document.querySelector<HTMLElement>('#status')!;
const output = document.querySelector<HTMLElement>('#snapshot')!;

control.subscribe((snapshot) => {
  showState(output, snapshot);
  renderErrors(snapshot.visibleErrors);
  setStatus(status, `Validation role: ${String(snapshot.context.userRole)}`, 'neutral');
});

bindSubmit(control.submit, 'Access configuration accepted', 'Access configuration rejected');
