interface ViewTab<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface ViewTabsProps<T extends string> {
  label: string;
  tabs: readonly ViewTab<T>[];
  value: T;
  onChange: (id: T) => void;
}

/** Segmented buttons that switch a list between its current items and its history. */
export function ViewTabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: ViewTabsProps<T>) {
  return (
    <div className="ll-seg-tabs" role="group" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={`ll-seg-tab${tab.id === value ? ' is-active' : ''}`}
          aria-pressed={tab.id === value}
          onClick={() => onChange(tab.id)}
        >
          {tab.count === undefined ? tab.label : `${tab.label} (${tab.count})`}
        </button>
      ))}
    </div>
  );
}
