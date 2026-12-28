/** Keeps a name in one piece when English and Arabic share a line. */
function isolate(text: string): string {
  return `\u2068${text}\u2069`;
}

/** "Cedar House, unit 101" in the reader's language. */
export function formatPlace(building: string, unit: string, isRtl: boolean): string {
  return isRtl
    ? `${isolate(building)}، وحدة ${isolate(unit)}`
    : `${isolate(building)}, unit ${isolate(unit)}`;
}

/** Joins short facts into one line, using the comma of the reader's language. */
export function joinFacts(
  facts: readonly (string | null | undefined | false)[],
  isRtl: boolean
): string {
  return facts
    .filter((fact): fact is string => Boolean(fact))
    .map(isolate)
    .join(isRtl ? '، ' : ', ');
}

const LEFT_TO_RIGHT_MARK = '\u200E';

/** Keeps the sign before the number (`$50`) when an amount sits inside Arabic text. */
export function keepAmountOrder(amount: string): string {
  return LEFT_TO_RIGHT_MARK + amount;
}
