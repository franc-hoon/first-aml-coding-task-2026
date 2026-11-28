import { describe, expect, it } from 'vitest';
import { makeHorse } from '../../test/mockApi';
import { formSchema, toFormInput } from './formSchema';

describe('horse form schema', () => {
  it('validates name and trims it', () => {
    expect(formSchema.safeParse({
      name: '   ', favouriteFood: '', height: '', weight: '',
    }).success).toBe(false);
    expect(formSchema.safeParse({
      name: 'x'.repeat(61), favouriteFood: '', height: '', weight: '',
    }).success).toBe(false);

    const result = formSchema.parse({
      name: '  Poppy  ', favouriteFood: '  hot   chips ', height: '198.99', weight: '423.44',
    });
    expect(result).toEqual({
      name: 'Poppy',
      favouriteFood: 'hot chips',
      height: 198.99,
      weight: 423.44,
    });
  });

  it('requires height and weight', () => {
    expect(formSchema.safeParse({
      name: 'Poppy', favouriteFood: '', height: '', weight: '423.44',
    }).success).toBe(false);
    expect(formSchema.safeParse({
      name: 'Poppy', favouriteFood: '', height: '198.99', weight: '',
    }).success).toBe(false);
  });

  it('validates and parses decimal bounds', () => {
    expect(formSchema.safeParse({
      name: 'Poppy', favouriteFood: '', height: '29.99', weight: '',
    }).success).toBe(false);
    expect(formSchema.safeParse({
      name: 'Poppy', favouriteFood: '', height: '250.01', weight: '',
    }).success).toBe(false);
    expect(formSchema.safeParse({
      name: 'Poppy', favouriteFood: '', height: '198.99', weight: '423.44',
    }).success).toBe(true);
    expect(formSchema.safeParse({
      name: 'Poppy', favouriteFood: '', height: 'abc', weight: '',
    }).success).toBe(false);
  });

  it('maps horses and missing horses to string defaults', () => {
    expect(toFormInput(makeHorse({
      name: 'Poppy',
      profile: {
        favouriteFood: 'Apples',
        physical: { height: 198.99, weight: 423.44 },
      },
    }))).toEqual({
      name: 'Poppy',
      favouriteFood: 'Apples',
      height: '198.99',
      weight: '423.44',
    });
    expect(toFormInput()).toEqual({
      name: '',
      favouriteFood: '',
      height: '',
      weight: '',
    });
  });
});
