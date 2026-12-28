import './styles.css';
import type { ControlSubmitResult, ValidationError } from '@packages/control';

const links = [
  { href: '/', label: 'Profile' },
  { href: '/demos/validation.html', label: 'Validation' },
  { href: '/demos/context.html', label: 'Context' },
  { href: '/demos/register.html', label: 'Register' },
];

const activeDemo = document.body.dataset.demo;
const navigation = document.createElement('nav');

navigation.className = 'demo-nav';
navigation.setAttribute('aria-label', 'Control demos');
navigation.innerHTML = `
  <a class="brand" href="/">CONTROL<span>LAB</span></a>
  <div class="nav-links">
    ${
      links.map(({ href, label }) =>
        `<a href="${href}"${
          label.toLowerCase() === activeDemo ? ' aria-current="page"' : ''
        }>${label}</a>`
      ).join('')
    }
  </div>
`;
document.body.prepend(navigation);

export function showState(target: HTMLElement, value: unknown): void {
  target.textContent = JSON.stringify(value, null, 2);
}

export function setStatus(
  target: HTMLElement,
  message: string,
  tone: 'neutral' | 'success' | 'error' = 'neutral',
): void {
  target.textContent = message;
  target.dataset.tone = tone;
}

export function renderErrors(errors: ValidationError[]): void {
  for (const element of document.querySelectorAll<HTMLElement>('[data-error]'))
    element.textContent = errors.find(error => error.field === element.dataset.error)?.message ?? '';
}

export function bindSubmit(
  submit: () => Promise<ControlSubmitResult>,
  success: string | ((output: unknown) => string),
  invalid: string,
): void {
  const status = document.querySelector<HTMLElement>('#status')!;
  const form = document.querySelector('form')!;

  form.noValidate = true;
  form.addEventListener(
    'submit',
    async event => {
      event.preventDefault();

      try {
        const result = await submit();

        if (result.status === 'cancelled')
          setStatus(status, `Cancelled: ${result.reason}`);
        else if (result.status === 'invalid')
          setStatus(status, invalid, 'error');
        else
          setStatus(status, typeof success === 'string' ? success : success(result.values), 'success');
      } catch (error) {
        setStatus(status, String(error), 'error');
      }
    },
  );
}
