import * as Select from "@radix-ui/react-select";
export function Picker({
  label,
  items,
  value,
  change,
}: {
  label: string;
  items: string[];
  value: number;
  change: (n: number) => void;
}) {
  return (
    <Select.Root value={String(value)} onValueChange={(v) => change(Number(v))}>
      <Select.Trigger className="picker" aria-label={label}>
        <Select.Value />
        <Select.Icon asChild>
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <path d="M3 6l5 5 5-5" />
          </svg>
        </Select.Icon>
      </Select.Trigger>
      <Select.Content
        className="choices"
        position="popper"
        sideOffset={6}
        collisionPadding={12}
        align="start"
      >
        <Select.Viewport>
          {items.map((item, i) => (
            <Select.Item key={i} className="choice" value={String(i)}>
              <Select.ItemText>{item}</Select.ItemText>
              <Select.ItemIndicator>✓</Select.ItemIndicator>
            </Select.Item>
          ))}
        </Select.Viewport>
      </Select.Content>
    </Select.Root>
  );
}
