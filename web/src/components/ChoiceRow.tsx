"use client";

export interface ChoiceRowProps {
  name: string;
  source: string;
  why: string;
  checked: boolean;
  onChange: () => void;
  groupName?: string;
}

export function ChoiceRow({
  name,
  source,
  why,
  checked,
  onChange,
  groupName = "model",
}: ChoiceRowProps) {
  return (
    <label className="se-choice">
      <input
        type="radio"
        name={groupName}
        checked={checked}
        onChange={onChange}
      />
      <span className="se-choice__name">{name}</span>
      <span className="se-choice__src">{source}</span>
      <span className="se-choice__why">{why}</span>
    </label>
  );
}
