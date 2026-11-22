const filters = [
  { id: 'all', label: 'For you' },
  { id: 'sports', label: 'Sports' },
  { id: 'learning', label: 'Learning' },
  { id: 'culture', label: 'Culture' },
]

export default function FilterPills({ value, onChange }) {
  return (
    <div className="feed-filters" role="group" aria-label="Filter feed">
      {filters.map((filter) => (
        <button
          key={filter.id}
          className="feed-filter"
          type="button"
          aria-pressed={value === filter.id}
          onClick={() => onChange(filter.id)}
        >
          {filter.label}
        </button>
      ))}
    </div>
  )
}
