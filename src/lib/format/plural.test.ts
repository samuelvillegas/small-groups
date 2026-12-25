import { describe, expect, it } from 'vitest';
import { pluralize } from './plural.js';

describe('pluralize', () => {
	it('uses the singular form for 1', () => {
		expect(pluralize(1, 'persona', 'personas')).toBe('1 persona');
	});

	it('uses the plural form for other counts', () => {
		expect(pluralize(14, 'persona', 'personas')).toBe('14 personas');
		expect(pluralize(0, 'persona', 'personas')).toBe('0 personas');
	});

	it('works with irregular plurals', () => {
		expect(pluralize(1, 'semana', 'semanas')).toBe('1 semana');
		expect(pluralize(5, 'semana', 'semanas')).toBe('5 semanas');
		expect(pluralize(1, 'mes', 'meses')).toBe('1 mes');
		expect(pluralize(3, 'mes', 'meses')).toBe('3 meses');
	});

	it('treats negative counts as plural', () => {
		expect(pluralize(-1, 'persona', 'personas')).toBe('-1 personas');
	});
});
