import { runDemo as runGeneralDemo } from './general.js';
import { runDemo as runGroupDemo } from './group.js';
import { runDemo as runListDemo } from './list.js';
import { runDemo as runStringDemo } from './types/string.js';
import { runDemo as runNumberDemo } from './types/number.js';
import { runDemo as runBooleanDemo } from './types/boolean.js';
import { runDemo as runContextDemo } from './context.js';
import { runDemo as runTransformDemo } from './transform.js';

await runGeneralDemo();
await runGroupDemo();
await runListDemo();
await runStringDemo();
await runNumberDemo();
await runBooleanDemo();
await runContextDemo();
await runTransformDemo();
