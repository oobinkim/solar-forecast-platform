import {
  Children,
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  XAxis as RechartsXAxis,
} from "recharts";

function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

type AlertOptions = {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
};

export const Alert = {
  async show({ title, message }: AlertOptions) {
    window.alert(title ? `${title}\n\n${message}` : message);
  },
};

export function OverlayRoot() {
  return <div id="overlay-root" />;
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline";
  appearance?: "filled" | "text";
};

const ButtonRoot = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "secondary", appearance = "filled", ...props },
  ref
) {
  return (
    <button
      ref={ref}
      className={cn(
        "ds-button",
        `ds-button--${variant}`,
        `ds-button--${appearance}`,
        className
      )}
      {...props}
    />
  );
});

function ButtonText({ children }: { children: ReactNode }) {
  return <span className="ds-button__text">{children}</span>;
}

export const Button = Object.assign(ButtonRoot, {
  Text: ButtonText,
});

export function Loading({
  className,
}: {
  appearance?: string;
  className?: string;
}) {
  return <span className={cn("ds-loading", className)} aria-label="loading" />;
}

export function Divider({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  return <div className={cn("ds-divider", className)}>{children}</div>;
}

Divider.Line = function DividerLine() {
  return <div className="ds-divider__line" />;
};

Divider.Rectangle = function DividerRectangle() {
  return <div className="ds-divider__rectangle" />;
};

export function Callout({
  children,
  className,
  variant = "info",
}: {
  children?: ReactNode;
  className?: string;
  variant?: "info" | "warning" | "error";
}) {
  return (
    <div className={cn("ds-callout", `ds-callout--${variant}`, className)}>
      {children}
    </div>
  );
}

Callout.Icon = function CalloutIcon() {
  return <span className="ds-callout__icon" aria-hidden="true" />;
};

Callout.Description = function CalloutDescription({
  children,
}: {
  children?: ReactNode;
}) {
  return <div className="ds-callout__description">{children}</div>;
};

type TitleProps = {
  as?: ElementType;
  children?: ReactNode;
  className?: string;
};

const TitleRoot = function Title({
  as = "h3",
  children,
  className,
}: TitleProps) {
  const Component = as;
  return (
    <Component className={cn("ds-title", className)}>{children}</Component>
  );
};

function TitleSubtitle({ children }: { children?: ReactNode }) {
  return <span className="ds-title__subtitle">{children}</span>;
}

export const Title = Object.assign(TitleRoot, {
  Subtitle: TitleSubtitle,
});

type SearchBarRootProps = HTMLAttributes<HTMLDivElement>;

const SearchBarRoot = forwardRef<HTMLDivElement, SearchBarRootProps>(
  function SearchBar({ className, ...props }, ref) {
    return (
      <div ref={ref} className={cn("ds-searchbar", className)} {...props} />
    );
  }
);

function SearchBarTitle({ children }: { children?: ReactNode }) {
  return <div className="ds-searchbar__title">{children}</div>;
}

const SearchBarInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(function SearchBarInput({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn("ds-searchbar__input", className)}
      {...props}
    />
  );
});

export const SearchBar = Object.assign(SearchBarRoot, {
  Title: SearchBarTitle,
  Input: SearchBarInput,
});

type DropdownProps = {
  children?: ReactNode;
  className?: string;
  anchorRef?: React.RefObject<HTMLElement | null>;
  onClose?: () => void;
  closeOnOutsideClick?: boolean;
  closeOnEscape?: boolean;
  placement?: string;
  offset?: number;
};

function DropdownRoot({
  children,
  className,
  anchorRef,
  onClose,
  closeOnOutsideClick = false,
  closeOnEscape = true,
}: DropdownProps) {
  useEffect(() => {
    if (!closeOnOutsideClick && !closeOnEscape) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (!closeOnOutsideClick) {
        return;
      }

      const target = event.target as Node | null;
      const anchor = anchorRef?.current;
      if (anchor && target && anchor.contains(target)) {
        return;
      }
      onClose?.();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (closeOnEscape && event.key === "Escape") {
        onClose?.();
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [anchorRef, closeOnEscape, closeOnOutsideClick, onClose]);

  return <div className={cn("ds-dropdown", className)}>{children}</div>;
}

function DropdownContent({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("ds-dropdown__content", className)}>{children}</div>
  );
}

export const Dropdown = Object.assign(DropdownRoot, {
  Content: DropdownContent,
});

type TextFieldContextValue = {
  invalid?: boolean;
  inputId: string;
  type?: string;
};

const TextFieldContext = createContext<TextFieldContextValue | null>(null);

type FieldContainerProps = {
  children?: ReactNode;
  className?: string;
  invalid?: boolean;
  type?: string;
  maxLength?: number;
  format?: string;
} & HTMLAttributes<HTMLDivElement>;

function FieldContainer({
  children,
  className,
  invalid,
  type,
  ...props
}: FieldContainerProps) {
  const inputId = useId();
  const value = useMemo(
    () => ({ invalid, inputId, type }),
    [inputId, invalid, type]
  );

  return (
    <TextFieldContext.Provider value={value}>
      <div
        className={cn("ds-field", invalid && "ds-field--invalid", className)}
        {...props}
      >
        {children}
      </div>
    </TextFieldContext.Provider>
  );
}

const TextFieldInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(function TextFieldInput({ className, type, ...props }, ref) {
  const context = useContext(TextFieldContext);

  return (
    <input
      ref={ref}
      id={context?.inputId}
      type={type ?? context?.type}
      aria-invalid={context?.invalid || undefined}
      className={cn("ds-field__input", className)}
      {...props}
    />
  );
});

function FieldHelperText({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  const context = useContext(TextFieldContext);
  return (
    <div
      className={cn(
        "ds-field__helper",
        context?.invalid && "ds-field__helper--invalid",
        className
      )}
    >
      {children}
    </div>
  );
}

function FieldIcon({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  return <span className={cn("ds-field__icon", className)}>{children}</span>;
}

export const TextField = Object.assign(FieldContainer, {
  Input: TextFieldInput,
  HelperText: FieldHelperText,
  Icon: FieldIcon,
});

const TextAreaInput = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function TextAreaInput({ className, ...props }, ref) {
  const context = useContext(TextFieldContext);

  return (
    <textarea
      ref={ref}
      id={context?.inputId}
      aria-invalid={context?.invalid || undefined}
      className={cn("ds-textarea__input", className)}
      {...props}
    />
  );
});

export const TextArea = Object.assign(FieldContainer, {
  Input: TextAreaInput,
  HelperText: FieldHelperText,
});

type CheckBoxProps = {
  children?: ReactNode;
  value?: boolean;
  onChange?: (value: boolean) => void;
  className?: string;
};

const CheckBoxContext = createContext<{ checked: boolean } | null>(null);

function CheckBoxRoot({
  children,
  value = false,
  onChange,
  className,
}: CheckBoxProps) {
  return (
    <CheckBoxContext.Provider value={{ checked: value }}>
      <label className={cn("ds-checkbox", className)}>
        <input
          type="checkbox"
          checked={value}
          onChange={event => onChange?.(event.target.checked)}
        />
        <span className="ds-checkbox__control" />
        <span className="ds-checkbox__content">{children}</span>
      </label>
    </CheckBoxContext.Provider>
  );
}

function CheckBoxTitle({ children }: { children?: ReactNode }) {
  const context = useContext(CheckBoxContext);
  return (
    <span
      className={cn("ds-checkbox__title", context?.checked && "is-checked")}
    >
      {children}
    </span>
  );
}

export const CheckBox = Object.assign(CheckBoxRoot, {
  Title: CheckBoxTitle,
});

type MenuContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
};

const MenuContext = createContext<MenuContextValue | null>(null);

const MenuRoot = forwardRef<
  HTMLButtonElement,
  {
    children?: ReactNode;
    className?: string;
    variant?: "error";
  }
>(function Menu({ children, className, variant }, ref) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node | null;
      if (triggerRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  return (
    <MenuContext.Provider value={{ open, setOpen, triggerRef }}>
      <div
        className={cn(
          "ds-menu",
          variant === "error" && "ds-menu--error",
          className
        )}
      >
        {Children.map(children, child => {
          if (isValidElement(child) && child.type === MenuTrigger) {
            return cloneElement(
              child as ReactElement<{ forwardedRef?: typeof ref }>,
              {
                forwardedRef: ref,
              }
            );
          }
          return child;
        })}
      </div>
    </MenuContext.Provider>
  );
});

function MenuTrigger({
  children,
  forwardedRef,
}: {
  children?: ReactNode;
  forwardedRef?: React.Ref<HTMLButtonElement>;
}) {
  const context = useContext(MenuContext);
  return (
    <button
      ref={node => {
        context?.triggerRef && (context.triggerRef.current = node);
        if (typeof forwardedRef === "function") {
          forwardedRef(node);
        } else if (forwardedRef && "current" in forwardedRef) {
          forwardedRef.current = node;
        }
      }}
      type="button"
      className="ds-menu__trigger"
      onClick={() => context?.setOpen(!context.open)}
    >
      <span>{children}</span>
      <span aria-hidden="true">▾</span>
    </button>
  );
}

function MenuSubText({ children }: { children?: ReactNode }) {
  return <div className="ds-menu__subtext">{children}</div>;
}

function MenuContent({ children }: { children?: ReactNode }) {
  const context = useContext(MenuContext);
  if (!context?.open) {
    return null;
  }

  return <div className="ds-menu__content">{children}</div>;
}

function MenuItem({
  children,
  disabled,
  onClick,
}: {
  children?: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}) {
  const context = useContext(MenuContext);
  return (
    <button
      type="button"
      className="ds-menu__item"
      disabled={disabled}
      onClick={() => {
        onClick?.();
        context?.setOpen(false);
      }}
    >
      {children}
    </button>
  );
}

export const Menu = Object.assign(MenuRoot, {
  Trigger: MenuTrigger,
  SubText: MenuSubText,
  Content: MenuContent,
  Item: MenuItem,
});

type SegmentedButtonContextValue = {
  value: string | string[];
  onSelect?: (value: string) => void;
  matrix?: "row" | "column";
};

const SegmentedButtonContext =
  createContext<SegmentedButtonContextValue | null>(null);

function SegmentedButtonRoot({
  children,
  className,
  value,
  onChange,
  matrix = "row",
}: {
  children?: ReactNode;
  className?: string;
  value: string | string[];
  onChange?: (value: any) => void;
  isSingle?: boolean;
  matrix?: "row" | "column";
}) {
  return (
    <SegmentedButtonContext.Provider
      value={{
        value,
        matrix,
        onSelect: next => onChange?.(next),
      }}
    >
      <div
        className={cn(
          "ds-segmented",
          matrix === "column" && "ds-segmented--column",
          className
        )}
      >
        {children}
      </div>
    </SegmentedButtonContext.Provider>
  );
}

function SegmentedButtonItem({
  children,
  value,
  onClick,
}: {
  children?: ReactNode;
  value: string;
  onClick?: () => void;
}) {
  const context = useContext(SegmentedButtonContext);
  const isActive = Array.isArray(context?.value)
    ? context.value.includes(value)
    : context?.value === value;

  return (
    <button
      type="button"
      className={cn("ds-segmented__item", isActive && "is-active")}
      onClick={() => {
        context?.onSelect?.(value);
        onClick?.();
      }}
    >
      {children}
    </button>
  );
}

function SegmentedButtonText({ children }: { children?: ReactNode }) {
  return <span>{children}</span>;
}

export const SegmentedButton = Object.assign(SegmentedButtonRoot, {
  Item: SegmentedButtonItem,
  Text: SegmentedButtonText,
});

const ToolButtonContext = createContext<SegmentedButtonContextValue | null>(
  null
);

function ToolButtonRoot({
  children,
  className,
  value,
  onChange,
  matrix = "column",
}: {
  children?: ReactNode;
  className?: string;
  value: string | string[];
  onChange?: (value: any) => void;
  matrix?: "row" | "column";
}) {
  return (
    <ToolButtonContext.Provider
      value={{
        value,
        matrix,
        onSelect: next => onChange?.(next),
      }}
    >
      <div
        className={cn(
          "ds-toolbutton",
          matrix === "row" && "ds-toolbutton--row",
          className
        )}
      >
        {children}
      </div>
    </ToolButtonContext.Provider>
  );
}

function ToolButtonItem({
  children,
  value,
  onClick,
}: {
  children?: ReactNode;
  value?: string;
  onClick?: () => void;
}) {
  const context = useContext(ToolButtonContext);
  const isActive =
    typeof value === "string" &&
    (Array.isArray(context?.value)
      ? context.value.includes(value)
      : context?.value === value);

  return (
    <button
      type="button"
      className={cn("ds-toolbutton__item", isActive && "is-active")}
      onClick={() => {
        if (value) {
          context?.onSelect?.(value);
        }
        onClick?.();
      }}
    >
      {children}
    </button>
  );
}

function ToolButtonIcon({
  children,
  className,
  onClick,
}: {
  children?: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <span
      className={cn("ds-toolbutton__icon", className)}
      onClick={event => {
        event.stopPropagation();
        onClick?.();
      }}
    >
      {children}
    </span>
  );
}

export const ToolButton = Object.assign(ToolButtonRoot, {
  Item: ToolButtonItem,
  Icon: ToolButtonIcon,
});

type ChartProps = {
  children?: ReactNode;
  className?: string;
  height?: number;
  style?: CSSProperties;
};

export function Chart({
  children,
  className,
  height = 240,
  style,
}: ChartProps) {
  return (
    <div className={cn("ds-chart", className)} style={{ height, ...style }}>
      {children}
    </div>
  );
}

type BarsSeriesProps = {
  dataKey: string;
  name?: string;
  color: string;
  showLabel?: boolean;
  labelFormatter?: (value: string | number) => string;
  tooltipContent?: string;
};

function BarsXAxis() {
  return null;
}

function BarsSeries(_: BarsSeriesProps) {
  return null;
}

type BarsProps = {
  data: Array<Record<string, string | number>>;
  series?: Array<{ dataKey: string; name: string; color: string }>;
  maxValue?: number;
  children?: ReactNode;
  className?: string;
};

const BarsRoot = forwardRef<HTMLDivElement, BarsProps>(function Bars(
  { data, series = [], maxValue, children },
  _
) {
  const xAxisRequested = Children.toArray(children).some(
    child => isValidElement(child) && child.type === BarsXAxis
  );

  const explicitSeries = Children.toArray(children)
    .filter(child => isValidElement(child) && child.type === BarsSeries)
    .map(child => (child as ReactElement<BarsSeriesProps>).props);

  const mergedSeries: BarsSeriesProps[] =
    explicitSeries.length > 0
      ? explicitSeries
      : series.map(item => ({
          ...item,
          showLabel: false,
        }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={data}
        margin={{ top: 12, right: 12, left: 12, bottom: 0 }}
        barCategoryGap={16}
      >
        <CartesianGrid vertical={false} stroke="#eef2f7" />
        {xAxisRequested && (
          <RechartsXAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#6b7280", fontSize: 12 }}
          />
        )}
        {mergedSeries.map(item => (
          <Bar
            key={item.dataKey}
            dataKey={item.dataKey}
            name={item.name}
            fill={item.color}
            radius={[8, 8, 0, 0]}
            maxBarSize={64}
            isAnimationActive={false}
          >
            {data.map((_, index) => (
              <Cell key={`${item.dataKey}-${index}`} fill={item.color} />
            ))}
            {item.showLabel && (
              <LabelList
                dataKey={item.dataKey}
                position="top"
                formatter={value =>
                  item.labelFormatter
                    ? item.labelFormatter(value)
                    : String(value)
                }
                style={{ fill: "#374151", fontSize: 12 }}
              />
            )}
          </Bar>
        ))}
        {/* Invisible domain guard for a consistent headroom */}
        {typeof maxValue === "number" && maxValue > 0 && (
          <Bar dataKey={() => maxValue} hide />
        )}
      </BarChart>
    </ResponsiveContainer>
  );
});

export const Bars = Object.assign(BarsRoot, {
  XAxis: BarsXAxis,
  Series: BarsSeries,
});
