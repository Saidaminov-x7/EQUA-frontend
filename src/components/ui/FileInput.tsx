import { forwardRef, type InputHTMLAttributes } from 'react';

export type FileInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'defaultValue'>;

/** Native file selection control for custom upload flows. */
export const FileInput = forwardRef<HTMLInputElement, FileInputProps>((props, ref) => (
  <input {...props} ref={ref} type="file" />
));

FileInput.displayName = 'FileInput';
