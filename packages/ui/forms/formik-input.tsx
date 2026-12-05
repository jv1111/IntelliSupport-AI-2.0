'use client';

import { useField } from 'formik';

import { Input, type InputProps } from './input';
import {
  PasswordInput,
  type PasswordInputProps,
} from './password-input';

export interface FormikInputProps extends Omit<
  PasswordInputProps,
  | 'name'
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'onBlur'
  | 'error'
  | 'type'
  | 'trailingAdornment'
> {
  name: string;
  type?: InputProps['type'];
}

export function FormikInput({
  name,
  type = 'text',
  ...props
}: FormikInputProps) {
  const [field, meta] = useField<string>(name);
  const error = meta.touched ? meta.error : undefined;

  const {
    showPasswordIcon,
    hidePasswordIcon,
    showPasswordLabel,
    hidePasswordLabel,
    ...inputProps
  } = props;

  if (type === 'password') {
    return (
      <PasswordInput
        {...field}
        {...inputProps}
        error={error}
        showPasswordIcon={showPasswordIcon}
        hidePasswordIcon={hidePasswordIcon}
        showPasswordLabel={showPasswordLabel}
        hidePasswordLabel={hidePasswordLabel}
      />
    );
  }

  return (
    <Input
      {...field}
      {...inputProps}
      type={type}
      error={error}
    />
  );
}
