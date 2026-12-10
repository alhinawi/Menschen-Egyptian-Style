export default function mount(){
/* KB A1.1 p46/p47 gap-fill: Egyptian Arabic for printed rows that had no curated entry. Reviewed text, no machine copy. */
const W:Record<string,string>={
 "konzert":"حفلة موسيقية",
};
const P:Record<string,string>={
 "leider habe ich doch":"للأسف معنديش وقت خالص. بس هنشوف بعض قريب، تمام؟",
 "vielleicht können wir morgen":"يمكن نقدر نروح المسرح بكره بالليل.",
 "abend ins theater gehen":"يمكن نقدر نروح المسرح بكره بالليل.",
 "keine zeit wir":"للأسف معنديش وقت خالص. بس هنشوف بعض قريب، تمام؟",
 "uns aber bald okay":"للأسف معنديش وقت خالص. بس هنشوف بعض قريب، تمام؟",
 "vielleicht können wir morgen abend ins theater gehen":"يمكن نقدر نروح المسرح بكره بالليل.",
 "hallo manuel":"أهلاً يا مانويل!",
 "leider habe ich doch keine zeit":"للأسف معنديش وقت خالص.",
 "wir sehen uns aber bald, okay?":"بس هنشوف بعض قريب، تمام؟",
 "lg karina":"تحياتي، كارينا",
 "ins konzert":"لحفلة موسيقية …",
 "in eine ausstellung":"لمعرض …",
 "lg liebe und grüße":"تحياتي، سلام (اختصار Liebe Grüße)",
 "ich kann leider nicht":"للأسف مش هقدر",
 "ich gehe":"أنا رايح …",
};
const w=(window as any);w.MENSCHEN_WORDS=w.MENSCHEN_WORDS||{};w.MENSCHEN_PHRASES=w.MENSCHEN_PHRASES||{};
Object.assign(w.MENSCHEN_WORDS,W);Object.assign(w.MENSCHEN_PHRASES,P);
}
