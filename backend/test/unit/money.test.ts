import { describe, expect, it } from 'vitest';
import { fromMinorUnits, multiplyMoney, toMinorUnits } from '../../src/shared/money.js';

describe('money', () => {
  it('multiplies without floating point drift', () => {
    expect(multiplyMoney('0.10', 3)).toBe('0.30');
    expect(multiplyMoney('19.99', 3)).toBe('59.97');
  });

  it('stays exact beyond the safe integer range', () => {
    expect(multiplyMoney('1000000.00', 100_000_000)).toBe('100000000000000.00');
  });

  it('round-trips minor units', () => {
    expect(fromMinorUnits(toMinorUnits('5'))).toBe('5.00');
    expect(fromMinorUnits(toMinorUnits('5.5'))).toBe('5.50');
    expect(fromMinorUnits(7n)).toBe('0.07');
  });

  it.each(['-1', '1.234', 'abc', ''])('rejects %j', (value) => {
    expect(() => toMinorUnits(value)).toThrow(RangeError);
  });
});
