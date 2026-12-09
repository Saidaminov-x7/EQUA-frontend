import { forwardRef, type InputHTMLAttributes } from 'react';

export type ColorInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>;

export const ColorInput = forwardRef<HTMLInputElement, ColorInputProps>((props, ref) => (
  <input {...props} ref={ref} type="color" />
));

ColorInput.displayName = 'ColorInput';
