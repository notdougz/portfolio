let smoothScroll;

export function setSmoothScroll(instance) {
  smoothScroll = instance;
}

export function scrollToPosition(top, behavior = "smooth") {
  if (smoothScroll) {
    smoothScroll.scrollTo(top, {
      immediate: behavior === "instant",
      duration: behavior === "instant" ? 0 : 0.9,
    });
  } else {
    window.scrollTo({ top, behavior });
  }
}

// Layout position, ignoring the offsets entrance animations apply while hidden.
function documentTop(element) {
  let top = 0;
  for (let node = element; node; node = node.offsetParent)
    top += node.offsetTop;
  return top;
}

// Where a section "sits": its content just under the header.
export function anchorTop(target) {
  const header = document.querySelector(".site-header")?.offsetHeight || 78;
  const top = documentTop(target);
  // The flower blooms above the contact title: there, the section's edge is the top.
  if (target.querySelector(".petal-flower")) return Math.max(0, top - header);
  const padding = parseFloat(getComputedStyle(target).paddingTop);
  return Math.max(0, top + padding - header - 20);
}

// Where a scroll-driven entrance must be finished: when the element's center
// reaches `ratio` of the window, or earlier if a link to its section stops there.
export function settleAt(element, ratio) {
  const center = documentTop(element) + element.offsetHeight / 2;
  return Math.min(
    center - innerHeight * ratio,
    anchorTop(element.closest("section")),
  );
}
