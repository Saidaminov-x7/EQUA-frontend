import { forwardRef, type InputHTMLAttributes } from 'react';

export type RangeInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>;

/** Native range control used by image and model adjustments. */
export const RangeInput = forwardRef<HTMLInputElement, RangeInputProps>((props, ref) => (
  <input {...props} ref={ref} type="range" />
));

RangeInput.displayName = 'RangeInput';
