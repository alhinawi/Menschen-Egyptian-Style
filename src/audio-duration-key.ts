// The duration the player remembers for the track it is on is keyed by the CD and
// track number in the file name (cd<digits>-track<digits>). A name without that
// part has no key at all: nothing is ever stored under it, and nothing is ever
// read back with it, so a file whose name does not match cannot inherit the
// duration of the file that played before it.
// Two limits, written down so nobody has to work them out again:
// 1. The key is the CD and track number only, not the book. Two books that both have a CD2
//    track 03 share the key. It cannot bite today, because a player never switches books; it
//    would if one ever did.
// 2. There is no zero-padding normalisation, so cd2-track2 and cd2-track02 produce different
//    keys. It fails safe - the remembered duration is simply not found and the flash comes back
//    for that file - but it fails silently, which is worth knowing before anyone debugs it.
const KEY=/cd(\d+)-track(\d+)/i;
export type DurationMemory={track:string;value:number};
export const emptyDurationMemory:DurationMemory={track:'',value:0};
export function durationKey(src:string|null|undefined):string{
 const m=(src||'').match(KEY);return m?m[1]+'-'+m[2]:'';
}
export function rememberDuration(memory:DurationMemory,src:string|null|undefined,duration:number):DurationMemory{
 const key=durationKey(src);
 return key&&Number.isFinite(duration)&&duration>0?{track:key,value:duration}:memory;
}
export function rememberedDuration(memory:DurationMemory,key:string):number{
 return key&&memory.track===key?memory.value:0;
}
