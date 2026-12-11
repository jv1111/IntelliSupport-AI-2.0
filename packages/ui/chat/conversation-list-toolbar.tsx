import { SearchInput } from '../forms/search-input';
import { FilterTabs, type FilterTabOption } from '../navigation/filter-tabs';

export interface ConversationListToolbarProps<Filter extends string = string> {
  search: string;
  filter?: Filter;
  filterOptions?: readonly FilterTabOption<Filter>[];
  onSearchChange: (value: string) => void;
  onFilterChange?: (value: Filter) => void;
}

export function ConversationListToolbar<Filter extends string>({
  search,
  filter,
  filterOptions,
  onSearchChange,
  onFilterChange,
}: ConversationListToolbarProps<Filter>) {
  return (
    <div className="ui-divider-border-b space-y-3 p-3.5 sm:p-4">
      <SearchInput
        aria-label="Filter conversations"
        placeholder="Filter conversations..."
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        size="sm"
        containerClassName="w-full"
        className="text-xs"
      />

      {filter !== undefined && filterOptions && onFilterChange && (
        <FilterTabs<Filter>
          ariaLabel="Conversation type"
          options={filterOptions}
          value={filter}
          onValueChange={onFilterChange}
        />
      )}
    </div>
  );
}
