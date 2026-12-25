/**
 * Spanish pluralization (doc 05 §8): singular/plural only, no CLDR plural
 * categories ("one", "few", "many"...) needed for Spanish.
 */

/** "1 persona" / "14 personas" */
export function pluralize(count: number, singular: string, plural: string): string {
	return `${count} ${count === 1 ? singular : plural}`;
}
