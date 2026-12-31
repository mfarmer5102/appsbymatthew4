const without_parentheses = (text) => text.replace(/\s*\([^)]*\)/g, '');
const escape_regex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const NUMERAL = '[IVX]+(?![A-Za-z0-9])';

/**
 * Whether a text names a project. "AppsByMatthew III" counts for the title
 * "AppsByMatthew III (AWS Version)", "Verdantime I, II and III" counts for all three,
 * and "Verdantime II" never counts for "Verdantime I".
 */
export function mentions_title(text, title) {
    const plain_text = without_parentheses(text.replace(/[*_`]/g, ''));
    const plain_title = without_parentheses(title).trim();

    const [, family, numeral] = plain_title.match(/^(.*\S)\s+([IVX]+)$/) ?? [];
    if (!numeral) {
        return new RegExp(`(?<![A-Za-z0-9])${escape_regex(plain_title)}(?![A-Za-z0-9])`, 'i').test(plain_text);
    }

    const series = new RegExp(
        `(?<![A-Za-z0-9])${escape_regex(family)}\\s+(${NUMERAL}(?:(?:\\s*[,&/–-]\\s*|\\s+)(?:(?:and|or|to)\\s+)?${NUMERAL})*)`,
        'gi',
    );
    return [...plain_text.matchAll(series)]
        .some(([, numerals]) => numerals.toUpperCase().match(/[IVX]+/g).includes(numeral));
}
