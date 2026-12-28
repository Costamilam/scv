import { runDemo as runGeneralDemo } from './general';
import { runDemo as runGroupDemo } from './group';
import { runDemo as runListDemo } from './list';
import { runDemo as runStringDemo } from './types/string';
import { runDemo as runNumberDemo } from './types/number';
import { runDemo as runBooleanDemo } from './types/boolean';
import { runDemo as runContextDemo } from './context';
import { runDemo as runTransformDemo } from './transform';

await runGeneralDemo();
await runGroupDemo();
await runListDemo();
await runStringDemo();
await runNumberDemo();
await runBooleanDemo();
await runContextDemo();
await runTransformDemo();
