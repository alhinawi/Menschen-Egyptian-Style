// Unit check of the reader player's duration memory (src/audio-duration-key.ts).
// Plain data: no browser, no DOM. Run with `node tests/audio-duration-key.test.cjs`
// (uses Node's built-in TypeScript type stripping, so it needs Node 22.18 or newer).
const assert=require('node:assert/strict');
const{durationKey,emptyDurationMemory,rememberDuration,rememberedDuration}=require('../src/audio-duration-key.ts');

// Two real files in the tree whose names carry no cd<digits>-track<digits> part:
// the pronunciation index files for lessons 10-12.
const A='assets/pronunciation/a11l1012s001.mp3';
const B='assets/pronunciation/a11l1012s002.mp3';
// Two more, played by the ab-a12 native twin for pages 31-46 (NativeAB12P31to46).
const C='assets/ab-a12-track18.mp3';
const D='assets/ab-a12-track19.mp3';
// Two names that do carry the part.
const M1='ab-a12-cd2-track02.mp3';
const M2='ab-a12-cd2-track03.mp3';

// 1. A name without the part has no key at all. The two non-matching names get the
// SAME empty key, not two different keys: the guard is key presence plus equality,
// so an empty key can never match a stored one.
assert.equal(durationKey(A),'');
assert.equal(durationKey(B),'');
assert.equal(durationKey(A),durationKey(B));
assert.equal(durationKey(C),'');
assert.equal(durationKey(D),'');
assert.equal(durationKey('ab-a12-cd2.mp3'),'');

// 2. A matching name gets a key, and two different tracks get different keys.
assert.equal(durationKey(M1),'2-02');
assert.equal(durationKey(M2),'2-03');
assert.notEqual(durationKey(M1),durationKey(M2));
assert.equal(durationKey('assets/kb-cd1-track22.mp3'),'1-22');
assert.equal(durationKey('AB-A12-CD2-TRACK03.MP3'),'2-03');

// 3. A duration is stored under the matching name only.
const stored=rememberDuration(emptyDurationMemory,M1,81.44);
assert.deepEqual(stored,{track:'2-02',value:81.44});
assert.deepEqual(rememberDuration(emptyDurationMemory,A,42),emptyDurationMemory,'a non-matching name stores nothing');
assert.deepEqual(rememberDuration(stored,A,42),stored,'a non-matching name does not overwrite the stored duration');

// 4. A non-matching name reads nothing back, even with a duration in memory.
assert.equal(rememberedDuration(stored,durationKey(A)),0);
assert.equal(rememberedDuration(stored,durationKey(B)),0);
assert.equal(rememberedDuration(stored,durationKey(C)),0);
assert.equal(rememberedDuration(stored,durationKey(D)),0);
assert.equal(rememberedDuration(stored,''),0);

// 5. A matching name still reads its own, and only its own.
assert.equal(rememberedDuration(stored,'2-02'),81.44);
assert.equal(rememberedDuration(stored,'2-03'),0);
assert.equal(rememberedDuration(stored,'1-22'),0);

// 6. A zero or unknown duration is never remembered, so a swap that reports 0
// cannot replace a real one.
assert.deepEqual(rememberDuration(emptyDurationMemory,M1,0),emptyDurationMemory);
assert.deepEqual(rememberDuration(emptyDurationMemory,M1,NaN),emptyDurationMemory);
assert.deepEqual(rememberDuration(stored,M1,0),stored);

// 7. Sensitivity check: the guard is what stops two non-matching names sharing a
// duration. Without the key requirement, file A would store under the empty key and
// file B would read it back.
const storeWithoutKey=(src,duration)=>({track:durationKey(src),value:duration});
const unguardedRead=(memory,key)=>memory.track===key?memory.value:0;
const leaky=storeWithoutKey(A,42);
assert.equal(unguardedRead(leaky,durationKey(B)),42,'without the key requirement B inherits A');
assert.equal(rememberedDuration(leaky,durationKey(B)),0,'the shipped guard refuses it');
assert.equal(rememberedDuration(leaky,durationKey(C)),0);

console.log('duration-key unit checks passed:',[
 `key(${A})=''`,
 `key(${B})=''`,
 `key(${C})=''`,
 `key(${D})=''`,
 `key(${M1})='${durationKey(M1)}'`,
 `key(${M2})='${durationKey(M2)}'`,
 `read under ${A}=${rememberedDuration(stored,durationKey(A))}`,
 `read under ${M1}=${rememberedDuration(stored,durationKey(M1))}`,
].join(' '));
