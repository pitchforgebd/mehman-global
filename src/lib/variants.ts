import { cx } from "@/lib/cx";

/**
 * A small cva-style variant helper — docs/15 section 5.
 *
 * Deliberately local rather than pulling in `tailwind-variants`: the public
 * bundle is budgeted at 130-160 KB (docs/12 section 1) and this is the whole
 * feature set we need.
 */
type VariantShape = Record<string, Record<string, string>>;

/**
 * Boolean is allowed so a flag variant can be written `block` / `block={false}`
 * at the call site while the config still keys it as "true" / "false".
 */
type VariantProps<V extends VariantShape> = {
  [K in keyof V]?: keyof V[K] | boolean | null | undefined;
};

type Config<V extends VariantShape> = {
  base?: string;
  variants: V;
  defaults?: VariantProps<V>;
  /** Classes applied only when every variant in `when` matches. */
  compound?: Array<{ when: VariantProps<V>; class: string }>;
};

export function variants<V extends VariantShape>(config: Config<V>) {
  return function resolve(props?: VariantProps<V> & { class?: string }): string {
    // Merge explicitly rather than spreading: a component that destructures an
    // optional prop passes `{ variant: undefined }`, and spreading that would
    // overwrite the default with undefined and drop every variant class.
    type Picked = string | number | boolean | null | undefined;
    const chosen = { ...config.defaults } as Record<string, Picked>;
    for (const [key, value] of Object.entries(props ?? {})) {
      if (value !== undefined && key !== "class") chosen[key] = value as Picked;
    }
    const classes: string[] = [];

    if (config.base) classes.push(config.base);

    for (const key of Object.keys(config.variants) as Array<keyof V>) {
      const picked = chosen[key as string];
      if (picked == null) continue;
      const found = config.variants[key]?.[String(picked)];
      if (found) classes.push(found);
    }

    for (const rule of config.compound ?? []) {
      const matches = (Object.keys(rule.when) as Array<keyof V>).every(
        (key) => String(chosen[key as string]) === String(rule.when[key]),
      );
      if (matches) classes.push(rule.class);
    }

    if (props?.class) classes.push(props.class);
    return cx(classes);
  };
}

export type { VariantProps };
