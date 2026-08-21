import { describe, expect, it } from 'vitest';

import { AjvJsonSchemaValidator } from '../../src/validators/ajvProvider';

/** A fake Ajv engine that counts `compile()` calls. */
function countingAjv() {
    let compiles = 0;
    const fake = {
        compile: () => {
            compiles += 1;
            return Object.assign(() => true, { errors: undefined });
        },
        getSchema: () => undefined,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        errorsText: (_errors?: any) => ''
    };
    return { fake, compiles: () => compiles };
}

describe('AjvJsonSchemaValidator compile caching (#2605)', () => {
    it('compiles an $id-less schema once across repeated calls with the same object', () => {
        const { fake, compiles } = countingAjv();
        const provider = new AjvJsonSchemaValidator(fake);
        const schema = { type: 'object', properties: { q: { type: 'string' } } };

        provider.getValidator(schema);
        provider.getValidator(schema);
        provider.getValidator(schema);

        expect(compiles()).toBe(1);
    });

    it('compiles once for structurally identical schemas delivered as separate objects', () => {
        // The actual leak: every tools/list refresh delivers a fresh object with
        // identical content. Without caching each one recompiles and is retained
        // forever in Ajv's scope.
        const { fake, compiles } = countingAjv();
        const provider = new AjvJsonSchemaValidator(fake);
        const make = () => ({ type: 'object', properties: { q: { type: 'string' } } });

        provider.getValidator(make());
        provider.getValidator(make());

        expect(compiles()).toBe(1);
    });

    it('compiles distinct schemas independently', () => {
        const { fake, compiles } = countingAjv();
        const provider = new AjvJsonSchemaValidator(fake);

        provider.getValidator({ type: 'string' });
        provider.getValidator({ type: 'number' });

        expect(compiles()).toBe(2);
    });

    it('still validates correctly through a cached validator', () => {
        const provider = new AjvJsonSchemaValidator();
        const schema = { type: 'object', properties: { a: { type: 'string' } }, required: ['a'] };

        const first = provider.getValidator<{ a: string }>(schema);
        const second = provider.getValidator<{ a: string }>({ ...schema });

        expect(first({ a: 'x' }).valid).toBe(true);
        expect(second({ a: 'x' }).valid).toBe(true);
        expect(second({ a: 1 as unknown as string }).valid).toBe(false);
    });
});
