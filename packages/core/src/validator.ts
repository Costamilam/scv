import type {
  FieldMetadata,
  FieldValidator,
  ValidateOptions,
  ValidationContext,
  ValidationError,
  ValidationResult,
} from './types.js';

function cloneValue<T>(value: T, seen = new WeakMap<object, unknown>()): T {
  if (value === null || typeof value !== 'object') return value;

  const cached = seen.get(value);
  if (cached) return cached as T;

  if (value instanceof Date) {
    const copy = new Date(value.getTime());
    seen.set(value, copy);
    return copy as T;
  }

  if (value instanceof RegExp) {
    const copy = new RegExp(value.source, value.flags);
    copy.lastIndex = value.lastIndex;
    seen.set(value, copy);
    return copy as T;
  }

  if (value instanceof Map) {
    const copy = new Map();
    seen.set(value, copy);
    for (const [key, entry] of value) copy.set(cloneValue(key, seen), cloneValue(entry, seen));
    return copy as T;
  }

  if (value instanceof Set) {
    const copy = new Set();
    seen.set(value, copy);
    for (const entry of value) copy.add(cloneValue(entry, seen));
    return copy as T;
  }

  if (value instanceof ArrayBuffer) {
    const copy = value.slice(0);
    seen.set(value, copy);
    return copy as T;
  }

  if (ArrayBuffer.isView(value)) {
    const buffer = cloneValue(value.buffer);
    const copy = value instanceof DataView
      ? new DataView(buffer, value.byteOffset, value.byteLength)
      : new (value.constructor as new (buffer: ArrayBufferLike, offset: number, length: number) => ArrayBufferView)(
          buffer,
          value.byteOffset,
          (value as unknown as { length: number }).length,
        );
    seen.set(value, copy);
    return copy as T;
  }

  const copy = Array.isArray(value) ? [] : Object.create(Object.getPrototypeOf(value));
  seen.set(value, copy);
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor) continue;
    if ('value' in descriptor) descriptor.value = cloneValue(descriptor.value, seen);
    Object.defineProperty(copy, key, descriptor);
  }
  return copy;
}

function writeTransformedValue(parentData: Record<string, unknown>, fieldName: string, value: unknown): void {
  if (Object.prototype.hasOwnProperty.call(parentData, fieldName)) {
    parentData[fieldName] = value;
    return;
  }

  const arrayIndex = /^.*\[(\d+)\]$/.exec(fieldName);
  if (Array.isArray(parentData) && arrayIndex) {
    parentData[Number(arrayIndex[1])] = value;
  }
}

export class Validator {
  readonly #rules: FieldValidator<unknown>[];
  readonly #fields: Record<string, Validator> | null;
  #listItemValidator: Validator | null;
  #subgroupValidator: Validator | null;

  constructor(
    rules: FieldValidator<unknown>[] = [],
    fields?: Record<string, Validator>,
    options?: {
      listItemValidator?: Validator | null;
      subgroupValidator?: Validator | null;
    },
  ) {
    this.#rules = rules;
    this.#fields = fields ?? null;
    this.#listItemValidator = options?.listItemValidator ?? null;
    this.#subgroupValidator = options?.subgroupValidator ?? null;
  }

  /**
   * Computed metadata.
   * - Group validators: `{ fieldName: { ...fieldMeta }, ... }`.
   * - Field validators: merged metadata from all rules.
   */
  get meta(): FieldMetadata {
    const result: FieldMetadata = {};

    if (this.#fields) {
      const fieldsMeta: FieldMetadata = {};
      for (const key in this.#fields) {
        fieldsMeta[key] = this.#fields[key].meta;
      }
      result.fields = fieldsMeta;
    }

    if (this.#listItemValidator) {
      result.of = this.#listItemValidator.meta;
    }

    for (const rule of this.#rules) {
      const nextMeta = rule instanceof Validator ? rule.meta : 'metadata' in rule && typeof rule.metadata !== 'function' ? rule.metadata : null;
      if (nextMeta) {
        Object.assign(result, nextMeta);
      }
    }

    return result;
  }

  /** @internal Runs this validator's rules as a field-level check. */
  async _runRules(
    fieldName: string,
    value: unknown,
    parentData: Record<string, unknown>,
    valueResult?: { value: unknown },
    writeToParent = true,
    rootSchemaMetadata: FieldMetadata = this.meta,
    validationContext: ValidationContext = {},
  ): Promise<ValidationError | ValidationError[] | null> {
    let currentValue = value;
    const transformContext: ValidationContext = {
      ...rootSchemaMetadata,
      ...this.meta,
      ...validationContext,
      field: fieldName,
      data: parentData,
      context: validationContext,
      metadata: this.meta,
      schema: rootSchemaMetadata,
    };

    for (const rule of this.#rules) {
      const transform = rule.transform;
      const mode = rule.transformMode ?? 'before';

      if (typeof transform === 'function' && mode === 'before') {
        const nextValue = await transform(currentValue as never, transformContext);
        currentValue = nextValue;

        if (writeToParent) writeTransformedValue(parentData, fieldName, nextValue);
      }
    }

    const errors: ValidationError[] = [];

    for (const rule of this.#rules) {
      const error = await rule.validate(fieldName, currentValue, parentData, transformContext);
      if (error !== null) {
        if (Array.isArray(error)) errors.push(...error);
        else errors.push(error);
      }
    }

    for (const rule of this.#rules) {
      const transform = rule.transform;
      const mode = rule.transformMode ?? 'before';

      if (typeof transform === 'function' && mode === 'after') {
        const nextValue = await transform(currentValue as never, transformContext);
        currentValue = nextValue;

        if (writeToParent) writeTransformedValue(parentData, fieldName, nextValue);
      }
    }

    if (this.#subgroupValidator instanceof Validator) {
      if (currentValue !== null && currentValue !== undefined && typeof currentValue === 'object' && !Array.isArray(currentValue)) {
        const result = await this.#subgroupValidator.validate(currentValue as Record<string, unknown>, { context: validationContext });
        currentValue = result.value;
        if (writeToParent) writeTransformedValue(parentData, fieldName, currentValue);
        if (!result.isValid) {
          for (const error of result.errors) {
            errors.push({ ...error, field: `${fieldName}.${error.field}` });
          }
        }
      }
    }

    if (this.#listItemValidator instanceof Validator) {
      if (Array.isArray(currentValue)) {
        for (let i = 0; i < currentValue.length; i++) {
          const itemError = await this.#listItemValidator._runRules(
            `${fieldName}[${i}]`,
            currentValue[i],
            currentValue as unknown as Record<string, unknown>,
            undefined,
            true,
            rootSchemaMetadata,
            validationContext,
          );
          if (itemError !== null) {
            if (Array.isArray(itemError)) errors.push(...itemError);
            else errors.push(itemError);
          }
        }
      }
    }

    if (this.#fields) {
      if (currentValue !== null && currentValue !== undefined && typeof currentValue === 'object' && !Array.isArray(currentValue)) {
        for (const key in this.#fields) {
          const fieldValidator = this.#fields[key];
          const childValue = (currentValue as Record<string, unknown>)[key];
          const childError = await fieldValidator._runRules(
            key,
            childValue,
            currentValue as Record<string, unknown>,
            undefined,
            true,
            rootSchemaMetadata,
            validationContext,
          );
          if (childError !== null) {
            if (Array.isArray(childError)) errors.push(...childError);
            else errors.push(childError);
          }
        }
      }
    }

    if (valueResult) valueResult.value = currentValue;
    if (errors.length === 0) return null;
    return errors.length === 1 ? errors[0] : errors;
  }

  /**
   * Validate an object against this group schema.
   *
   * @example
   * const result = schema.validate(data);
   * const result = schema.validate(data, { stopOnFirstError: true });
   */
  validate(
    data: Record<string, unknown>,
    options?: ValidateOptions,
  ): Promise<ValidationResult<Record<string, unknown>>>;
  validate(
    value: unknown,
    options?: ValidateOptions,
  ): Promise<ValidationResult>;
  validate(
    fieldName: string,
    value: unknown,
    parentData: Record<string, unknown>,
    options?: ValidateOptions,
  ): Promise<ValidationResult<Record<string, unknown>>>;
  async validate(
    dataOrField: Record<string, unknown> | unknown | string,
    valueOrOptions?: unknown | ValidateOptions,
    parentData?: Record<string, unknown>,
    fieldOptions?: ValidateOptions,
  ): Promise<ValidationResult> {
    if (typeof dataOrField === 'string' && parentData !== undefined) {
      const fieldName = dataOrField;
      const copiedParent = cloneValue(parentData ?? {});
      const copiedValue = cloneValue(valueOrOptions);
      copiedParent[fieldName] = copiedValue;
      const result = { value: copiedValue };
      const error = await this._runRules(fieldName, copiedValue, copiedParent, result, true, this.meta, fieldOptions?.context);
      if (error !== null) {
        if (Array.isArray(error)) return { isValid: false, errors: error, value: copiedParent };
        return { isValid: false, errors: [error], value: copiedParent };
      }
      return { isValid: true, errors: [], value: copiedParent };
    }

    const value = cloneValue(dataOrField);
    const options = valueOrOptions as ValidateOptions | undefined;

    if (!this.#fields && this.#rules.length > 0) {
      const valueResult = { value };
      const context = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
      const error = await this._runRules('value', value, context, valueResult, false, this.meta, options?.context);
      const list = Array.isArray(error) ? error : error ? [error] : [];
      return { isValid: list.length === 0, errors: list, value: valueResult.value };
    }

    if (!value || typeof value !== 'object' || Array.isArray(value) || !Object.keys(value as object).length) {
      const valueResult = { value };
      const error = await this._runRules('value', value, {}, valueResult, false, this.meta, options?.context);
      const list = Array.isArray(error) ? error : error ? [error] : [];
      return { isValid: list.length === 0, errors: list, value: valueResult.value };
    }

    const data = value as Record<string, unknown>;
    const errors: ValidationError[] = [];
    const rootSchemaMetadata = this.meta;

    if (this.#fields) {
      for (const key in this.#fields) {
        const fieldValidator = this.#fields[key];
        const fieldValue = data[key];
        const error = await fieldValidator._runRules(
          key,
          fieldValue,
          data,
          undefined,
          true,
          rootSchemaMetadata,
          options?.context,
        );
        if (error !== null) {
          if (Array.isArray(error)) errors.push(...error);
          else errors.push(error);
          if (options?.stopOnFirstError) break;
        }
      }
    }

    return { isValid: errors.length === 0, errors, value: data };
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
  async validateAt(path: string, data: Record<string, unknown>, options?: ValidateOptions): Promise<ValidationResult> {
    const copiedData = cloneValue(data);
    const segments = path.split('.');
    const lastSeg = segments[segments.length - 1];
    const pathToParent = segments.slice(0, -1);

    const { validator: parentValidator, data: parentData } = this.#navigate(pathToParent, copiedData);

    const errors: ValidationError[] = [];
    const isIdx = /^\d+$/.test(lastSeg);

    if (isIdx) {
      const idx = parseInt(lastSeg, 10);
      const array = parentData as unknown[];
      const value = array[idx];
      const itemValidator = parentValidator.#listItemValidator ?? parentValidator;
      const valueResult = { value };
      const error = await itemValidator._runRules(
        `[${idx}]`,
        value,
        array as unknown as Record<string, unknown>,
        valueResult,
        true,
        this.meta,
        options?.context,
      );
      array[idx] = valueResult.value;
      if (error !== null) {
        if (Array.isArray(error)) errors.push(...error);
        else errors.push(error);
      }
    } else {
      const fieldValidator = parentValidator.#fields?.[lastSeg];
      const value = (parentData as Record<string, unknown>)[lastSeg];
      const targetValidator = fieldValidator ?? parentValidator;
      const valueResult = { value };
      const error = await targetValidator._runRules(
        lastSeg,
        value,
        parentData as Record<string, unknown>,
        valueResult,
        true,
        this.meta,
        options?.context,
      );
      (parentData as Record<string, unknown>)[lastSeg] = valueResult.value;
      if (error !== null) {
        if (Array.isArray(error)) errors.push(...error);
        else errors.push(error);
      }
    }

    return { isValid: errors.length === 0, errors, value: copiedData };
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
      const idx = parseInt(seg, 10);
      const array = data as unknown[];
      const itemData = array[idx];
      const itemFieldValidator = this.#listItemValidator ?? this;
      const nextValidator = itemFieldValidator.#subgroupValidator ?? itemFieldValidator;
      return nextValidator.#navigate(rest, itemData);
    }

    const fieldValidator = this.#fields?.[seg];
    if (!fieldValidator) return { validator: this, data };

    const fieldData = (data as Record<string, unknown>)[seg];
    const nextValidator = fieldValidator.#subgroupValidator ?? fieldValidator;

    if (rest.length === 0) {
      return { validator: nextValidator, data: fieldData };
    }

    return nextValidator.#navigate(rest, fieldData);
  }
}
