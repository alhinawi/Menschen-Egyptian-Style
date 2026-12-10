export default function mount(){
/* KB A1.1 p46/p47 gap-fill: Egyptian Arabic for printed rows that had no curated entry. Reviewed text, no machine copy. */
const W:Record<string,string>={
};
const P:Record<string,string>={
 "ins konzert":"لحفلة موسيقية …",
 "in eine ausstellung":"لمعرض …",
 "lg liebe und grüße":"تحياتي، سلام (اختصار Liebe Grüße)",
 "ich kann leider nicht":"للأسف مش هقدر",
 "ich gehe":"أنا رايح …",
};
const w=(window as any);w.MENSCHEN_WORDS=w.MENSCHEN_WORDS||{};w.MENSCHEN_PHRASES=w.MENSCHEN_PHRASES||{};
Object.assign(w.MENSCHEN_WORDS,W);Object.assign(w.MENSCHEN_PHRASES,P);
}
