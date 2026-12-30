// Touch gestures (swipe to turn, pinch to zoom, pan while zoomed) have no test right now.
//
// This suite used to spawn tests/touch-regression.cjs, which opened the old file:// prototype at
// the repo root and called bookPage/bookZoom/#viewport. That prototype was deleted on 12 November
// 2026, so the child died with "bookPage is not defined" before it tested anything, while this
// suite still read as coverage. The reference is gone rather than repaired: a replacement has to
// drive dist/index.html through window.bookPage/window.menschenBook and assert a real
// #viewport.scrollLeft change, which is its own piece of work.
//
// The message below is printed on every run so nobody reads a green gate as "gestures are tested".
console.log('gesture-regressions: no touch gesture test exists; swipe, zoom and pan are NOT covered');
