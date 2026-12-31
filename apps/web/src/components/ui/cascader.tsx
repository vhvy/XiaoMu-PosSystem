import { useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "cn";
import { Popover, PopoverContent, PopoverTrigger } from "#comp/ui/popover.tsx";
import {
  buildCascaderColumns,
  buildColumnEntries,
  findCascaderOptionPath,
  isOptionSelectable,
  resolveActiveEntryKey,
  resolveCascaderLabel,
  type CascaderEntry,
  type CascaderOption
} from "./cascader-utils.ts";

export type { CascaderOption };

export interface CascaderProps<T extends string | number = number> {
  id?: string;
  options: CascaderOption<T>[];
  value: T | null;
  onValueChange: (value: T | null) => void;
  placeholder?: string;
  emptyOptionLabel?: string;
  fallbackLabel?: string;
  ariaLabel?: string;
  nestedHint?: string | null;
  disabled?: boolean;
  className?: string;
}

const rowBaseClass =
  "group/radio flex min-h-7 w-full items-center gap-2 rounded-sm px-2 py-1 text-left text-sm outline-none select-none hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground";

function RadioDot({ selected, disabled }: { selected: boolean; disabled?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-3.5 shrink-0 items-center justify-center rounded-full border transition-colors",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : disabled
            ? "border-border bg-muted/60"
            : "border-input bg-card group-hover/radio:border-primary"
      )}
    >
      {selected && <Check className="size-2.5 stroke-[3]" />}
    </span>
  );
}

interface CascaderRowProps<T extends string | number> {
  entry: CascaderEntry<T>;
  selectedValue: T | null;
  expandedValue?: T;
  selectedAncestorValue?: T;
  isActive: boolean;
  hasMoreItems?: boolean;
  emptyOptionLabel?: string;
  registerRef: (node: HTMLButtonElement | null) => void;
  onFocus: () => void;
  onSelect: (value: T | null) => void;
  onExpand: (value?: T) => void;
  onKeyDown: (event: React.KeyboardEvent) => void;
}

function CascaderRow<T extends string | number>({
  entry,
  selectedValue,
  expandedValue,
  selectedAncestorValue,
  isActive,
  hasMoreItems,
  emptyOptionLabel,
  registerRef,
  onFocus,
  onSelect,
  onExpand,
  onKeyDown
}: CascaderRowProps<T>) {
  if (entry.kind === "empty") {
    const selected = selectedValue === null;
    return (
      <div>
        <button
          ref={registerRef}
          type="button"
          role="option"
          tabIndex={isActive ? 0 : -1}
          aria-selected={selected}
          onFocus={onFocus}
          onMouseEnter={() => onExpand()}
          onClick={() => onSelect(null)}
          onKeyDown={onKeyDown}
          className={cn(rowBaseClass, selected && "bg-row-selected font-medium text-primary")}
        >
          <RadioDot selected={selected} />
          <span className="min-w-0 flex-1 truncate">{emptyOptionLabel}</span>
        </button>
        {hasMoreItems && <div className="my-1 border-b border-border" />}
      </div>
    );
  }

  const { option } = entry;
  const selectable = isOptionSelectable(option);
  const hasChildren = !!option.children?.length;
  const isSelected = selectedValue === option.value;
  const title = option.pathLabel ?? option.label;

  if (!hasChildren) {
    return (
      <button
        ref={registerRef}
        type="button"
        role="option"
        tabIndex={isActive ? 0 : -1}
        aria-selected={isSelected}
        aria-disabled={!selectable || undefined}
        title={selectable ? title : (option.disabledReason ?? title)}
        onFocus={onFocus}
        onMouseEnter={() => onExpand()}
        onClick={() => { if (selectable) onSelect(option.value); }}
        onKeyDown={onKeyDown}
        className={cn(
          rowBaseClass,
          !selectable && "text-muted-foreground",
          isSelected && "bg-row-selected font-medium text-primary"
        )}
      >
        <RadioDot selected={isSelected} disabled={!selectable} />
        <span className="min-w-0 flex-1 truncate">{option.label}</span>
        {option.badge && <span className="shrink-0 text-xs text-muted-foreground">{option.badge}</span>}
      </button>
    );
  }

  const isExpanded = expandedValue === option.value;
  const isSelectedAncestor = !isSelected && selectedAncestorValue === option.value;

  return (
    <div
      onMouseEnter={() => onExpand(option.value)}
      className={cn(
        "flex min-h-7 items-center rounded-sm text-sm select-none hover:bg-accent hover:text-accent-foreground",
        isSelected && "bg-row-selected font-medium text-primary",
        !isSelected && isExpanded && "bg-accent text-accent-foreground",
        !isSelected && !isExpanded && isSelectedAncestor && "font-medium text-primary"
      )}
    >
      {selectable ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label={`选择 ${title}`}
          title={`选择「${option.label}」`}
          onClick={event => {
            event.stopPropagation();
            onSelect(option.value);
          }}
          className="group/radio flex h-7 shrink-0 items-center rounded-l-sm pr-1.5 pl-2 outline-none hover:bg-primary/10"
        >
          <RadioDot selected={isSelected} />
        </button>
      ) : (
        <span
          aria-hidden="true"
          title={option.disabledReason}
          className="flex h-7 shrink-0 items-center pr-1.5 pl-2"
        >
          <RadioDot selected={false} disabled />
        </span>
      )}
      <button
        ref={registerRef}
        type="button"
        role="option"
        tabIndex={isActive ? 0 : -1}
        aria-selected={isSelected}
        aria-expanded={isExpanded}
        title={title}
        onFocus={onFocus}
        onClick={() => {
          onFocus();
          onExpand(option.value);
        }}
        onKeyDown={onKeyDown}
        className={cn(
          "flex min-h-7 min-w-0 flex-1 items-center gap-1 rounded-r-sm pr-1.5 pl-0.5 text-left outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset",
          !selectable && "text-muted-foreground"
        )}
      >
        <span className="min-w-0 flex-1 truncate">{option.label}</span>
        {option.badge && <span className="shrink-0 text-xs text-muted-foreground">{option.badge}</span>}
        <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
      </button>
    </div>
  );
}

interface CascaderColumnProps<T extends string | number> {
  level: number;
  nodes: CascaderOption<T>[];
  hasNested: boolean;
  selectedValue: T | null;
  expandedPath: T[];
  selectedValues: T[];
  activeKey?: string;
  emptyOptionLabel?: string;
  registerRef: (key: string) => (node: HTMLButtonElement | null) => void;
  onActiveChange: (key: string) => void;
  onFocusKey: (key: string) => void;
  onSelect: (value: T | null) => void;
  onExpandAt: (level: number, value?: T) => void;
}

function CascaderColumn<T extends string | number>({
  level,
  nodes,
  hasNested,
  selectedValue,
  expandedPath,
  selectedValues,
  activeKey,
  emptyOptionLabel,
  registerRef,
  onActiveChange,
  onFocusKey,
  onSelect,
  onExpandAt
}: CascaderColumnProps<T>) {
  const entries = buildColumnEntries(nodes, level, emptyOptionLabel);

  function enterFirstChild(option: CascaderOption<T>) {
    const firstChild = option.children?.[0];
    if (!firstChild) return;
    onExpandAt(level, option.value);
    requestAnimationFrame(() => onFocusKey(`${level + 1}:${String(firstChild.value)}`));
  }

  function handleKeyDown(event: React.KeyboardEvent, index: number, entry: CascaderEntry<T>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      const next = entries[(index + delta + entries.length) % entries.length];
      if (!next) return;
      onExpandAt(level, next.kind === "option" && next.option.children?.length ? next.option.value : undefined);
      onFocusKey(next.key);
      return;
    }
    if (event.key === "ArrowRight") {
      if (entry.kind !== "option" || !entry.option.children?.length) return;
      event.preventDefault();
      enterFirstChild(entry.option);
      return;
    }
    if (event.key === "ArrowLeft" && level > 0) {
      event.preventDefault();
      const parentValue = expandedPath[level - 1];
      if (parentValue !== undefined) onFocusKey(`${level - 1}:${String(parentValue)}`);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (entry.kind === "empty") onSelect(null);
      else if (isOptionSelectable(entry.option)) onSelect(entry.option.value);
      else enterFirstChild(entry.option);
    }
  }

  return (
    <div
      role="listbox"
      aria-label={`第 ${level + 1} 级选项`}
      className={cn("max-h-60 shrink-0 overflow-y-auto p-1", hasNested ? "w-44" : "w-full")}
    >
      {entries.length === 0 && (
        <p className="px-2 py-3 text-center text-xs text-muted-foreground">暂无可选项</p>
      )}
      {entries.map((entry, index) => (
        <CascaderRow
          key={entry.key}
          entry={entry}
          selectedValue={selectedValue}
          expandedValue={expandedPath[level]}
          selectedAncestorValue={selectedValues[level]}
          isActive={entry.key === activeKey}
          hasMoreItems={nodes.length > 0}
          emptyOptionLabel={emptyOptionLabel}
          registerRef={registerRef(entry.key)}
          onFocus={() => onActiveChange(entry.key)}
          onSelect={onSelect}
          onExpand={nextValue => onExpandAt(level, nextValue)}
          onKeyDown={event => handleKeyDown(event, index, entry)}
        />
      ))}
    </div>
  );
}

export function Cascader<T extends string | number = number>({
  id,
  options,
  value,
  onValueChange,
  placeholder = "请选择",
  emptyOptionLabel,
  fallbackLabel,
  ariaLabel,
  nestedHint = "点击左侧圆圈可选上级，点击名称展开下级",
  disabled,
  className
}: CascaderProps<T>) {
  const [open, setOpen] = useState(false);
  const [expandedPath, setExpandedPath] = useState<T[]>([]);
  const [activeKey, setActiveKey] = useState<string>();
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const hasNested = options.some(option => !!option.children?.length);
  const selectedNodes = findCascaderOptionPath(options, value);
  const selectedValues = selectedNodes.map(node => node.value);
  const columns = buildCascaderColumns(options, expandedPath);
  const displayLabel = resolveCascaderLabel({ value, selectedNodes, fallbackLabel, emptyOptionLabel, placeholder });

  const initialKey = value !== null && selectedValues.length > 0
    ? `${selectedValues.length - 1}:${String(value)}`
    : undefined;
  const resolvedActiveKey = resolveActiveEntryKey(columns, activeKey, initialKey, emptyOptionLabel);

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      const nextColumns = buildCascaderColumns(options, selectedValues);
      setExpandedPath(selectedValues);
      setActiveKey(resolveActiveEntryKey(nextColumns, undefined, initialKey, emptyOptionLabel));
    }
    setOpen(nextOpen);
  }

  function selectValue(next: T | null) {
    onValueChange(next);
    setOpen(false);
  }

  function expandAt(level: number, nextValue?: T) {
    setExpandedPath(prev => {
      if (nextValue === undefined) return prev.length > level ? prev.slice(0, level) : prev;
      if (prev[level] === nextValue && prev.length === level + 1) return prev;
      return [...prev.slice(0, level), nextValue];
    });
  }

  function focusKey(key: string) {
    setActiveKey(key);
    const el = itemRefs.current.get(key);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "nearest" });
  }

  function registerRef(key: string) {
    return (node: HTMLButtonElement | null) => {
      if (node) itemRefs.current.set(key, node);
      else itemRefs.current.delete(key);
    };
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel ? `${ariaLabel}：${displayLabel}` : undefined}
        onKeyDown={event => {
          if (event.key === "ArrowDown" && !open && !disabled) {
            event.preventDefault();
            handleOpenChange(true);
          }
        }}
        className={cn(
          "flex h-control w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-input bg-card px-2.5 text-sm text-card-foreground whitespace-nowrap outline-none select-none enabled:hover:border-ring focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50 data-popup-open:border-ring [&_svg]:shrink-0",
          value === null && !emptyOptionLabel && "text-muted-foreground",
          className
        )}
      >
        <span className="min-w-0 flex-1 truncate text-left" title={displayLabel}>
          {displayLabel}
        </span>
        <ChevronDown className="pointer-events-none size-4 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="bottom"
        sideOffset={2}
        className={cn(
          "overflow-hidden p-0",
          hasNested ? "max-w-[min(44rem,var(--available-width))]" : "w-(--anchor-width)"
        )}
        initialFocus={() => {
          const el = resolvedActiveKey ? itemRefs.current.get(resolvedActiveKey) ?? null : null;
          el?.scrollIntoView({ block: "nearest" });
          return el;
        }}
      >
        <div
          role="group"
          aria-label={ariaLabel ? `选择${ariaLabel}` : "级联选项"}
          className="flex divide-x divide-border overflow-x-auto"
        >
          {columns.map((nodes, level) => (
            <CascaderColumn
              key={level}
              level={level}
              nodes={nodes}
              hasNested={hasNested}
              selectedValue={value}
              expandedPath={expandedPath}
              selectedValues={selectedValues}
              activeKey={resolvedActiveKey}
              emptyOptionLabel={emptyOptionLabel}
              registerRef={registerRef}
              onActiveChange={setActiveKey}
              onFocusKey={focusKey}
              onSelect={selectValue}
              onExpandAt={expandAt}
            />
          ))}
        </div>
        {hasNested && nestedHint && (
          <p className="w-0 min-w-full border-t border-border bg-muted/50 px-2.5 py-1 text-xs leading-4 text-muted-foreground">
            {nestedHint}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
