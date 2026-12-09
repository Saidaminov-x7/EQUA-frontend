import { forwardRef, type InputHTMLAttributes } from 'react';

export type RadioInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>;

export const RadioInput = forwardRef<HTMLInputElement, RadioInputProps>((props, ref) => (
  <input {...props} ref={ref} type="radio" />
));

RadioInput.displayName = 'RadioInput';
