import { describe, expect, it } from 'vitest';
import { sum } from '#lib/sum.js';

describe('sum', () => {
	it('adds two numbers', () => {
		expect(sum(1, 1)).toBe(2);
	});
});
