export interface SectionHeadProps {
  number?: string;
  title: string;
  lede?: string;
}

export function SectionHead({ number, title, lede }: SectionHeadProps) {
  if (!number) {
    return (
      <header className="se-sec se-sec--plain">
        <h2 className="se-sec__title">{title}</h2>
        {lede && <p className="se-sec__lede">{lede}</p>}
      </header>
    );
  }

  return (
    <header className="se-sheet se-sec">
      <div className="se-margin">{number}</div>
      <div>
        <h2 className="se-sec__title">{title}</h2>
        {lede && <p className="se-sec__lede">{lede}</p>}
      </div>
    </header>
  );
}
