const demos = {
  general: () => import('../src/general.ts'),
  group: () => import('../src/group.ts'),
  list: () => import('../src/list.ts'),
  string: () => import('../src/types/string.ts'),
  number: () => import('../src/types/number.ts'),
  boolean: () => import('../src/types/boolean.ts'),
  context: () => import('../src/context.ts'),
  transform: () => import('../src/transform.ts'),
};

const requestedDemo = process.argv
  .slice(2)
  .find((argument) => argument !== '--')
  ?.replace(/\.tsx?$/, '')
  .replace(/^\.\/?/, '')
  .replace(/^src\//, '');

if (!requestedDemo || !(requestedDemo in demos)) {
  console.error(`Choose one demo: ${Object.keys(demos).join(', ')}`);
  process.exitCode = 1;
} else {
  const loadDemo = demos[requestedDemo as keyof typeof demos];
  const demo = await loadDemo();
  await demo.runDemo();
}
