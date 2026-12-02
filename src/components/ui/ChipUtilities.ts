import type { ReactNode } from 'react';

export interface SelectableChipOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  badge?: string;
  icon?: ReactNode;
  disabled?: boolean;
  disabledReason?: string;
}

export interface SelectionValidationResult {
  isValid: boolean;
  errorMessage?: string;
}

export function validateChipSelection<T extends string>({
  currentSelected,
  willSelect,
  min,
  max,
  disabledReason,
}: {
  currentSelected: readonly T[];
  targetValue: T;
  willSelect: boolean;
  min?: number;
  max?: number;
  disabledReason?: string;
}): SelectionValidationResult {
  if (disabledReason) {
    return { isValid: false, errorMessage: disabledReason };
  }

  const currentCount = currentSelected.length;

  if (!willSelect && min !== undefined && currentCount <= min) {
    return {
      isValid: false,
      errorMessage:
        min === 1
          ? 'Pelo menos uma opção deve permanecer selecionada.'
          : `Pelo menos ${min} opções devem permanecer selecionadas.`,
    };
  }

  if (willSelect && max !== undefined && currentCount >= max) {
    return {
      isValid: false,
      errorMessage: `Limite máximo de ${max} opção(ões) atingido.`,
    };
  }

  return { isValid: true };
}

export function filterChipOptions<T extends string>(
  options: readonly SelectableChipOption<T>[],
  query: string
): SelectableChipOption<T>[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...options];

  return options.filter((option) => {
    const matchLabel = option.label.toLowerCase().includes(normalized);
    const matchValue = option.value.toLowerCase().includes(normalized);
    const matchDescription = option.description?.toLowerCase().includes(normalized) ?? false;
    return matchLabel || matchValue || matchDescription;
  });
}
