import type {
  FieldMetadata,
  FieldValidator,
  ValidateOptions,
  ValidationError,
  ValidationResult,
} from './types.js';

export class Validator {
  readonly #rules: FieldValidator<unknown>[];
  readonly #fields: Record<string, Validator> | null;
  #listItemValidator: Validator | null;
  #subgroupValidator: Validator | null;
  #ownMeta: FieldMetadata;

  constructor(rules: FieldValidator<unknown>[], fields?: Record<string, Validator>) {
    this.#rules = rules;
    this.#fields = fields ?? null;
    this.#ownMeta = {};
    this.#listItemValidator = null;
    this.#subgroupValidator = null;

    // Extract child validators from list/subgroup rules for validateAt navigation
    for (const rule of rules) {
      if ('_itemValidator' in rule && rule._itemValidator instanceof Validator) {
        this.#listItemValidator = rule._itemValidator as Validator;
      }
      if ('_schema' in rule && rule._schema instanceof Validator) {
        this.#subgroupValidator = rule._schema as Validator;
      }
    }
  }

  /**
   * Computed metadata.
   * - Group validators: `{ fieldName: { ...fieldMeta }, ... }`.
   * - Field validators: merged metadata from all rules.
   */
  get meta(): FieldMetadata {
    const result: FieldMetadata = {};
    if (this.#fields) {
      for (const key in this.#fields) {
        result[key] = this.#fields[key].meta;
      }
    }
    for (const rule of this.#rules) {
      Object.assign(result, rule.metadata);
    }
    Object.assign(result, this.#ownMeta);
    return result;
  }

  /**
   * Override or add metadata entries. Returns `this` for chaining.
   *
   * @example
   * const schema = group({ age: field(number()) }).metadata({ version: 2 });
   * field(string()).metadata({ label: 'Full Name', required: false });
   */
  metadata(overrides: FieldMetadata): this {
    Object.assign(this.#ownMeta, overrides);
    return this;
  }

  /** @internal Runs this validator's rules as a field-level check. */
  _runRules(
    fieldName: string,
    value: unknown,
    parentData: Record<string, unknown>,
  ): ValidationError | ValidationError[] | null {
    for (const rule of this.#rules) {
      const error = rule.validate(fieldName, value, parentData);
      if (error !== null) return error;
    }
    return null;
  }

  /**
   * Validate an object against this group schema.
   *
   * @example
   * const result = schema.validate(data);
   * const result = schema.validate(data, { stopOnFirstError: true });
   */
  validate(data: Record<string, unknown>, options?: ValidateOptions): ValidationResult {
    const errors: ValidationError[] = [];

    if (this.#fields) {
      for (const key in this.#fields) {
        const fieldValidator = this.#fields[key];
        const value = data[key];
        const error = fieldValidator._runRules(key, value, data);
        if (error !== null) {
          if (Array.isArray(error)) errors.push(...error);
          else errors.push(error);
          if (options?.stopOnFirstError) break;
        }
      }
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * Validate a specific field by dot-separated path.
   * Numeric segments are treated as array indices.
   *
   * @example
   * schema.validateAt('address.street', data);
   * schema.validateAt('tags.2', data);
   * schema.validateAt('order.items.0.name', data);
   */
  validateAt(path: string, data: Record<string, unknown>): ValidationResult {
    const segments = path.split('.');
    const lastSeg = segments[segments.length - 1];
    const pathToParent = segments.slice(0, -1);

    const { validator: parentValidator, data: parentData } = this.#navigate(pathToParent, data);

    const errors: ValidationError[] = [];
    const isIdx = /^\d+$/.test(lastSeg);

    if (isIdx) {
      const idx = parseInt(lastSeg, 10);
      const array = parentData as unknown[];
      const value = array[idx];
      const itemValidator = parentValidator.#listItemValidator ?? parentValidator;
      const error = itemValidator._runRules(
        `[${idx}]`,
        value,
        array as unknown as Record<string, unknown>,
      );
      if (error !== null) {
        if (Array.isArray(error)) errors.push(...error);
        else errors.push(error);
      }
    } else {
      const fieldValidator = parentValidator.#fields?.[lastSeg];
      const value = (parentData as Record<string, unknown>)[lastSeg];
      const targetValidator = fieldValidator ?? parentValidator;
      const error = targetValidator._runRules(
        lastSeg,
        value,
        parentData as Record<string, unknown>,
      );
      if (error !== null) {
        if (Array.isArray(error)) errors.push(...error);
        else errors.push(error);
      }
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * Navigate through schema + data following the given path segments.
   * Returns the validator and data slice that represents the parent context
   * for the last segment of a `validateAt` path.
   */
  #navigate(segments: string[], data: unknown): { validator: Validator; data: unknown } {
    if (segments.length === 0) return { validator: this, data };

    const [seg, ...rest] = segments;
    const isIdx = /^\d+$/.test(seg);

    if (isIdx) {
      // Navigate into an array index
      const idx = parseInt(seg, 10);
      const array = data as unknown[];
      const itemData = array[idx];
      // The list item validator may itself wrap a subgroup (list of objects)
      const itemFieldValidator = this.#listItemValidator ?? this;
      const nextValidator = itemFieldValidator.#subgroupValidator ?? itemFieldValidator;
      return nextValidator.#navigate(rest, itemData);
    }

    const fieldValidator = this.#fields?.[seg];
    if (!fieldValidator) return { validator: this, data };

    const fieldData = (data as Record<string, unknown>)[seg];
    // Navigate into the subgroup if present; otherwise stay at field level (list fields, etc.)
    const nextValidator = fieldValidator.#subgroupValidator ?? fieldValidator;

    if (rest.length === 0) {
      return { validator: nextValidator, data: fieldData };
    }

    return nextValidator.#navigate(rest, fieldData);
  }
}
