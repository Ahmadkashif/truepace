/** A lit window whose bars are the hands of a clock. */
export function Mark({ size = 30 }: { size?: number }) {
  return <svg className="mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true"><path className="frame" d="M1 1h30v30H1z" /><path className="pane" d="M5 5h22v22H5z" /><path className="lit" d="M18 5h9v9h-9z" /><path className="frame" d="M14 5h4v9h9v4H14z" /></svg>;
}
export const Logo = () => <span className="logo"><Mark /><b>TruePace</b></span>;
