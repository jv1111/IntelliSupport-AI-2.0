import { forwardRef } from 'react';
import { Search } from 'lucide-react';
import { Input, type InputProps } from './input';

export type SearchInputProps = Omit<InputProps, 'type' | 'leadingIcon'>;

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  function SearchInput(props, ref) {
    return (
      <Input
        {...props}
        ref={ref}
        type="search"
        leadingIcon={<Search size={16} aria-hidden="true" />}
      />
    );
  },
);
