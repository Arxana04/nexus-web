/**
 * A link to an element on this page. GitHub Pages uses hash routes, where a
 * plain `#section` link would leave the page, so this scrolls instead.
 */
export default function JumpLink({ to, children, ...props }) {
  function jump(event) {
    const target = document.getElementById(to);
    if (!target) return;
    event.preventDefault();
    if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView();
  }
  return (
    <a href={"#" + to} onClick={jump} {...props}>
      {children}
    </a>
  );
}
