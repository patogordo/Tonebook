/** Lista paginada da API: `{ result: Paginated<T> }`. `E` é o formato de `extra`. Query: `page`, `items_per_page`, `search`, `sort_by`, `sort_order`, `filters[campo]`. */
export interface Paginated<T, E = unknown> {
  pagination: {
    total_items: number
    showing_items: number
    total_pages: number
    current_page: number
    previous_page: number
    next_page: number
  }
  data: T[]
  extra: E
}
