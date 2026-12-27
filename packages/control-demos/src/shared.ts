import './styles.css';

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
    ${links.map(({ href, label }) => `<a href="${href}"${label.toLowerCase() === activeDemo ? ' aria-current="page"' : ''}>${label}</a>`).join('')}
  </div>
`;
document.body.prepend(navigation);

export function showState(target: HTMLElement, value: unknown): void {
  target.textContent = JSON.stringify(value, null, 2);
}

export function setStatus(target: HTMLElement, message: string, tone: 'neutral' | 'success' | 'error' = 'neutral'): void {
  target.textContent = message;
  target.dataset.tone = tone;
}
