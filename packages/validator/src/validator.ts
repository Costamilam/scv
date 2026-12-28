import { cloneValue, formatPath, freezeTree, isPlainObject, parsePath } from '@packages/utils';
import type {
  FieldMetadata,
  Rule,
  ValidateOptions,
  ValidationContext,
  ValidationError,
  ValidationResult,
} from './types';
import { displayFieldName } from './utils/value';

type Path = (string | number)[];

type Data = Record<string, unknown>;

type Phase = 'before' | 'validate' | 'after';

export class Validator {
  readonly #rules: Rule[] = [];
  readonly #fields?: Record<string, Validator>;
  readonly #item?: Validator;

  constructor(
    rules: (Rule | Validator)[] = [],
    fields?: Record<string, Validator>,
    options?: { listItemValidator?: Validator },
  ) {
    this.#fields = fields;
    this.#item = options?.listItemValidator;

    for (const entry of rules) {
      if (!(entry instanceof Validator)) {
        this.#rules.push(entry);

        continue;
      }

      // Composition adds rules to this node, not a second validation cycle.
      if ((entry.#fields || entry.#item) && (this.#fields || this.#item))
        throw new TypeError('A field can have only one group or list schema');

      this.#fields ??= entry.#fields;
      this.#item ??= entry.#item;
      this.#rules.push(...entry.#rules);
    }
  }

  get meta(): FieldMetadata {
    const result: FieldMetadata = {};

    if (this.#fields) {
      result.fields = Object.fromEntries(
        Object.entries(this.#fields).map(([key, child]) => [key, child.meta]),
      );
    }

    if (this.#item)
      result.items = this.#item.meta;

    for (const rule of this.#rules)
      Object.assign(result, rule.metadata);

    return result;
  }

  async validate(data: unknown, options?: ValidateOptions): Promise<ValidationResult> {
    return this.#execute(data, [], options);
  }

  async validateAt(path: string, data: unknown, options?: ValidateOptions): Promise<ValidationResult> {
    const segments = parsePath(path);
    let schema: Validator = this;

    for (const key of segments) {
      const next: Validator | undefined = typeof key === 'number'
        ? schema.#item
      : schema.#fields && Object.prototype.hasOwnProperty.call(schema.#fields, key)
        ? schema.#fields[key]
        : undefined;

      if (!next)
        throw new RangeError(`Unknown schema path: ${path}`);

      schema = next;
    }

    return this.#execute(data, segments, options);
  }

  async #execute(data: unknown, scope: Path, options: ValidateOptions = {}): Promise<ValidationResult> {
    const errors: ValidationError[] = [];
    const schema = this.meta;
    const external = freezeTree(cloneValue(options.context ?? {}));
    const stopOnFirstError = options.stopOnFirstError ?? false;
    const stop = () => stopOnFirstError && errors.length > 0;
    const root = { value: cloneValue(data) };

    async function visit(
      node: Validator,
      phase: Phase,
      parent: Data,
      key: string | number,
      path: Path,
      tree: Data,
    ): Promise<void> {
      const field = formatPath(path) || null;
      const scoped = phase !== 'before' && path.length < scope.length;
      const target = scope[path.length];
      const present = Object.prototype.hasOwnProperty.call(parent, key);
      let value = present ? parent[key] : undefined;
      const metadata = node.meta;

      const context: ValidationContext = {
        field,
        metadata,
        schema,
        external,
        stopOnFirstError,
        get data() {
          return field === null ? (isPlainObject(value) ? value : {}) : parent;
        },
        get root() {
          return tree.value;
        },
      };

      const transform = async () => {
        for (const rule of node.#rules) {
          if (!rule.transform || (rule.transformMode ?? 'before') !== phase)
            continue;

          value = await rule.transform(value, context);

          if (value !== undefined || present)
            parent[key] = value;
        }
      };

      if (phase === 'before')
        await transform();

      if (phase === 'validate' && !scoped) {
        if (node.#fields && !isPlainObject(value) && (value !== undefined || field === null))
          errors.push({ field, rule: 'group', message: `${displayFieldName(field)} must be an object` });

        for (const rule of node.#rules) {
          if (stop())
            return;

          if (rule.transform)
            continue;

          const error = await rule.validate(field, value, context.data, context);

          if (!error)
            continue;

          const list = Array.isArray(error) ? error : [error];

          errors.push(...list);
        }

        if (stop())
          return;
      }

      if (node.#fields && isPlainObject(value)) {
        for (const [name, child] of Object.entries(node.#fields)) {
          if (scoped && name !== target)
            continue;

          await visit(child, phase, value, name, [...path, name], tree);

          if (phase === 'validate' && stop())
            return;
        }
      } else if (node.#item && Array.isArray(value)) {
        if (scoped && Number(target) >= value.length)
          throw new RangeError(`Missing index: ${formatPath(scope)}`);

        for (let i = 0; i < value.length; i++) {
          if (scoped && i !== target)
            continue;

          await visit(node.#item, phase, value as object as Data, i, [...path, i], tree);

          if (phase === 'validate' && stop())
            return;
        }
      } else if (scoped) {
        throw new RangeError(`Missing parent for ${formatPath(scope)}`);
      }

      if (phase === 'after' && !scoped)
        await transform();
    }

    await visit(this, 'before', root, 'value', [], root);

    const normalized = { value: freezeTree(cloneValue(root.value)) };

    await visit(this, 'validate', normalized, 'value', [], normalized);
    await visit(this, 'after', root, 'value', [], root);

    return { isValid: !errors.length, errors, value: root.value };
  }
}
