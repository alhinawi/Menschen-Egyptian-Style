// Group the flat word spans of a printed page into sentences.
//
// Book pages carry no sentence elements: the words are siblings in one container,
// so the boundaries have to come from the text itself. A sentence ends after a word
// whose text closes it (. ! ? … or a quote directly after one), and it also ends
// where the printed line ends, because a page breaks lines and a listener expects a
// press to stop where the line stops.
export interface WordLike {
  text: string;
  /** Identifier of the printed line or block the word sits in. Words in different
   *  blocks never share a sentence. Omit it when the page has no line information. */
  block?: string | number;
}

export interface SentenceGroup {
  /** Index of the first word of the group, inclusive. */
  from: number;
  /** Index of the last word of the group, inclusive. */
  to: number;
  /** The group's words joined with single spaces, for matching against a record. */
  text: string;
}

const CLOSERS = /[.!?…]["'“”»)]*$/;

export function groupSentences(words: WordLike[]): SentenceGroup[] {
  const groups: SentenceGroup[] = [];
  let from = 0;
  let block: string | number | undefined = words.length ? words[0].block : undefined;

  const push = (to: number) => {
    if (to < from) return;
    const text = words
      .slice(from, to + 1)
      .map((word) => word.text.trim())
      .filter(Boolean)
      .join(' ');
    if (text) groups.push({from, to, text});
  };

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const blockChanged = block !== undefined && word.block !== undefined && word.block !== block;
    if (blockChanged) {
      push(i - 1);
      from = i;
      block = word.block;
    }
    if (CLOSERS.test(word.text.trim())) {
      push(i);
      from = i + 1;
    }
  }
  push(words.length - 1);
  return groups;
}
