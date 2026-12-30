// Touch gestures (swipe to turn, pinch to zoom, pan while zoomed) have no test right now.
//
// This suite used to spawn tests/touch-regression.cjs, which opened the old file:// prototype at
// the repo root and called bookPage/bookZoom/#viewport. That prototype was deleted on 12 November
// 2026, so the child died with "bookPage is not defined" before it tested anything, while this
// suite still read as coverage. The reference is gone rather than repaired: a replacement has to
// drive dist/index.html through window.bookPage/window.menschenBook and assert a real
// #viewport.scrollLeft change, which is its own piece of work.
//
// The notice is printed by a child process and read back here, so deleting it turns the suite red
// instead of leaving a green gate with zero assertions behind it.
const {execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const NOTICE='gesture-regressions: no touch gesture test exists; swipe, zoom and pan are NOT covered';
if(process.argv.includes('--notice')){console.log(NOTICE);process.exit(0)}
const out=execFileSync(process.execPath,[__filename,'--notice'],{encoding:'utf8'});
assert(out.includes('no touch gesture test exists'),'the touch coverage notice must stay in this suite: without it a green gate claims gestures are tested');
assert(out.includes('swipe, zoom and pan are NOT covered'),'the notice must name what is not covered');
console.log(NOTICE);
