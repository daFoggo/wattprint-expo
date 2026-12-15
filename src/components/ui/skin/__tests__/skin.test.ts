import fs from 'fs';
import path from 'path';

import {
  actionsheetBackdropStyle,
  actionsheetContentStyle,
  actionsheetDragIndicatorStyle,
  actionsheetItemStyle,
  actionsheetItemTextStyle,
} from '@/components/ui/skin/actionsheet';
import { badgeIconStyle, badgeStyle, badgeTextStyle } from '@/components/ui/skin/badge';
import {
  buttonHitSlop,
  buttonIconStyle,
  buttonSpinnerColorStyle,
  buttonStyle,
  buttonTextStyle,
} from '@/components/ui/skin/button';
import { cardStyle } from '@/components/ui/skin/card';
import { dividerStyle } from '@/components/ui/skin/divider';
import { headingStyle } from '@/components/ui/skin/heading';
import { iconStyle } from '@/components/ui/skin/icon';
import { inputFieldStyle, inputIconStyle, inputStyle } from '@/components/ui/skin/input';
import {
  modalBackdropStyle,
  modalContentStyle,
  modalFooterStyle,
} from '@/components/ui/skin/modal';
import { pressableStyle } from '@/components/ui/skin/pressable';
import { progressFilledTrackStyle, progressStyle } from '@/components/ui/skin/progress';
import {
  switchStyle,
  switchThumbClassName,
  switchTrackOffClassName,
  switchTrackOnClassName,
} from '@/components/ui/skin/switch';
import { textStyle } from '@/components/ui/skin/text';

const tokens = (cls: string) => cls.split(/\s+/).filter(Boolean);

describe('skin layer', () => {
  test('button uses pill shape, role tokens, 40 dp visible height + hitSlop for 48 dp target', () => {
    const primary = tokens(buttonStyle({ variant: 'default', size: 'default' }));
    expect(primary).toContain('rounded-full');
    expect(primary).toContain('bg-primary-strong');
    expect(primary).toContain('data-[active=true]:bg-primary-strong/90');
    expect(primary).toContain('data-[disabled=true]:opacity-40');
    expect(primary).toContain('min-h-10');
    expect(buttonHitSlop.default).toEqual({ top: 4, bottom: 4, left: 0, right: 0 });
    expect(buttonHitSlop.sm).toEqual({ top: 4, bottom: 4, left: 0, right: 0 });

    const lg = tokens(buttonStyle({ variant: 'default', size: 'lg' }));
    expect(lg).toContain('min-h-12');
    expect(buttonHitSlop.lg).toBeUndefined();

    const icon = tokens(buttonStyle({ variant: 'default', size: 'icon' }));
    expect(icon).toContain('min-h-12');
    expect(icon).toContain('min-w-12');

    const destructive = tokens(buttonStyle({ variant: 'destructive' }));
    expect(destructive).toContain('bg-destructive');
    expect(destructive).toContain('data-[active=true]:bg-destructive/90');
    expect(destructive.some((t) => t.startsWith('dark:'))).toBe(false);

    const outline = tokens(buttonStyle({ variant: 'outline' }));
    expect(outline).toContain('bg-background');
    expect(outline).toContain('border-border');
    expect(outline).toContain('data-[active=true]:bg-accent');

    const secondary = tokens(buttonStyle({ variant: 'secondary' }));
    expect(secondary).toContain('bg-secondary');

    expect(
      tokens(buttonTextStyle({ parentVariants: { variant: 'default', size: 'default' } })),
    ).toContain('text-primary-foreground');
    expect(
      tokens(buttonTextStyle({ parentVariants: { variant: 'link', size: 'default' } })),
    ).toContain('text-primary-strong');
    expect(tokens(buttonSpinnerColorStyle({ parentVariants: { variant: 'default' } }))).toContain(
      'accent-primary-foreground',
    );
    expect(
      tokens(buttonIconStyle({ parentVariants: { variant: 'destructive', size: 'default' } })),
    ).toContain('text-destructive-foreground');
  });

  test('input is filled bg-secondary, rounded-2xl, 48 dp, focus ring and error destructive', () => {
    const root = tokens(inputStyle({}));
    expect(root).toContain('h-12');
    expect(root).toContain('min-h-12');
    expect(root).toContain('bg-secondary');
    expect(root).toContain('rounded-2xl');
    expect(root).toContain('border-transparent');
    expect(root).toContain('data-[focus=true]:border-ring');
    expect(root).toContain('data-[invalid=true]:border-destructive');
    expect(root).toContain('data-[disabled=true]:opacity-40');
    expect(tokens(inputFieldStyle({}))).toContain('text-base');
    // the 2 dp border shrinks the wrapper's content box, so the field spans the full 48 dp touch target
    expect(tokens(inputFieldStyle({}))).toEqual(expect.arrayContaining(['h-12', '-my-0.5']));
    expect(tokens(inputIconStyle({}))).toContain('text-muted-foreground');
  });

  test('card is bg-card, rounded-3xl, no border and no shadow', () => {
    const def = tokens(cardStyle({ size: 'default' }));
    expect(def).toContain('bg-card');
    expect(def).toContain('rounded-3xl');
    expect(def).toContain('p-4');
    expect(def).toContain('gap-3');
    expect(def.some((t) => t.startsWith('border') || t.startsWith('shadow'))).toBe(false);
    expect(tokens(cardStyle({ size: 'sm' }))).toContain('p-3');
  });

  test('switch is 52x32 pill with primary-strong on track', () => {
    const sw = tokens(switchStyle({ size: 'md' }));
    expect(sw).toContain('w-[52px]');
    expect(sw).toContain('h-8');
    expect(sw).toContain('rounded-full');
    expect(sw).not.toContain('data-[disabled=true]:opacity-40');
    expect(switchTrackOnClassName).toBe('accent-primary-strong');
    expect(switchTrackOffClassName).toBe('accent-input');
    expect(switchThumbClassName).toBe('accent-switch-thumb');
  });

  test('badge uses pill shape and role tokens without dark: overrides', () => {
    expect(tokens(badgeStyle({ variant: 'default' }))).toEqual(
      expect.arrayContaining(['rounded-full', 'bg-primary-strong']),
    );
    const destructive = tokens(badgeStyle({ variant: 'destructive' }));
    expect(destructive).toContain('bg-destructive');
    expect(destructive.some((t) => t.startsWith('dark:'))).toBe(false);
    expect(tokens(badgeTextStyle({ parentVariants: { variant: 'destructive' } }))).toContain(
      'text-destructive-foreground',
    );
    expect(tokens(badgeIconStyle({ parentVariants: { variant: 'outline' } }))).toContain(
      'text-foreground',
    );
    const success = tokens(badgeStyle({ variant: 'success' }));
    expect(success).toContain('bg-primary/15');
    expect(success.some((t) => t.startsWith('dark:'))).toBe(false);
    expect(tokens(badgeTextStyle({ parentVariants: { variant: 'success' } }))).toContain(
      'text-primary-strong',
    );
    expect(tokens(badgeIconStyle({ parentVariants: { variant: 'success' } }))).toContain(
      'text-primary-strong',
    );
    const warning = tokens(badgeStyle({ variant: 'warning' }));
    expect(warning).toContain('bg-warning/15');
    expect(warning.some((t) => t.startsWith('dark:'))).toBe(false);
    expect(tokens(badgeTextStyle({ parentVariants: { variant: 'warning' } }))).toContain(
      'text-warning-strong',
    );
    expect(tokens(badgeIconStyle({ parentVariants: { variant: 'warning' } }))).toContain(
      'text-warning-strong',
    );
  });

  test('progress uses muted track, primary fill, pill radius and 8/12 dp thicknesses', () => {
    const md = tokens(progressStyle({ orientation: 'horizontal', size: 'md' }));
    expect(md).toEqual(expect.arrayContaining(['bg-muted', 'rounded-full', 'h-2']));
    expect(tokens(progressStyle({ orientation: 'horizontal', size: 'lg' }))).toContain('h-3');
    expect(tokens(progressFilledTrackStyle({ orientation: 'horizontal' }))).toEqual(
      expect.arrayContaining(['bg-primary', 'rounded-full']),
    );
  });

  test('modal dialog uses bg-popover, 28 dp radius, 50% overlay backdrop and end-aligned footer', () => {
    expect(tokens(modalBackdropStyle({}))).toContain('bg-overlay/50');
    const content = tokens(modalContentStyle({ parentVariants: { size: 'md' } }));
    expect(content).toEqual(expect.arrayContaining(['bg-popover', 'rounded-[28px]', 'p-6']));
    expect(tokens(modalFooterStyle({}))).toContain('justify-end');
  });

  test('actionsheet uses bg-popover, 24 dp top radius, 56 dp items and 32x4 grabber', () => {
    expect(tokens(actionsheetBackdropStyle({}))).toContain('bg-overlay/50');
    expect(tokens(actionsheetContentStyle({}))).toEqual(
      expect.arrayContaining(['bg-popover', 'rounded-t-3xl']),
    );
    expect(tokens(actionsheetItemStyle({}))).toEqual(
      expect.arrayContaining([
        'min-h-14',
        'data-[active=true]:bg-accent',
        'data-[disabled=true]:opacity-40',
      ]),
    );
    expect(tokens(actionsheetItemTextStyle({}))).toContain('text-foreground');
    expect(tokens(actionsheetDragIndicatorStyle({}))).toEqual(
      expect.arrayContaining(['w-8', 'h-1', 'rounded-full', 'bg-input']),
    );
  });

  test('text, heading, divider, pressable and icon use design-system tokens', () => {
    expect(tokens(textStyle({ size: 'md' }))).toEqual(
      expect.arrayContaining(['text-foreground', 'text-base']),
    );
    expect(tokens(textStyle({ isTruncated: true }))).toContain('line-clamp-1');

    expect(tokens(headingStyle({ size: '2xl' }))).toEqual(
      expect.arrayContaining(['text-foreground', 'font-bold', 'tracking-tight', 'text-3xl']),
    );

    expect(tokens(dividerStyle({ orientation: 'horizontal' }))).toEqual(
      expect.arrayContaining(['bg-border', 'h-px']),
    );
    expect(tokens(dividerStyle({ orientation: 'vertical' }))).toEqual(
      expect.arrayContaining(['bg-border', 'w-px']),
    );

    expect(tokens(pressableStyle({}))).toContain('data-[disabled=true]:opacity-40');

    expect(tokens(iconStyle({ size: 'lg' }))).toEqual(
      expect.arrayContaining(['text-foreground', 'h-5', 'w-5']),
    );
  });

  test('vendored src/components/ui contains no inline tva( calls', () => {
    const uiDir = path.resolve(__dirname, '../..');
    const skinDir = path.resolve(__dirname, '..');
    const offenders = fs
      .readdirSync(uiDir, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name))
      .map((e) => path.join(e.parentPath, e.name))
      .filter((f) => !f.startsWith(skinDir + path.sep))
      .filter((f) => /\btva\s*\(/.test(fs.readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
