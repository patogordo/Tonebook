import type { LocationQueryValue } from 'vue-router'

type QueryPatch = Record<string, string | string[] | undefined>

const asList = (value: LocationQueryValue | LocationQueryValue[] | undefined) =>
  (Array.isArray(value) ? value : [value]).filter((item): item is string => typeof item === 'string' && item !== '')

/**
 * Troca parâmetros da URL sem empilhar histórico. Filtro novo volta para a
 * primeira página (`pagina` sai da URL), a não ser que `keepPage` seja `true`.
 */
export function useQueryPatch() {
  const route = useRoute()
  const router = useRouter()
  return (patch: QueryPatch, keepPage = false) =>
    router.replace({ query: { ...route.query, ...(keepPage ? {} : { pagina: undefined }), ...patch } })
}

/** Página da lista na URL (`?pagina=2`): voltar, recarregar e mandar o link mantêm a página. */
export function usePageQuery(key = 'pagina') {
  const route = useRoute()
  const patch = useQueryPatch()
  return computed({
    get: () => Math.max(1, Math.trunc(Number(asList(route.query[key])[0])) || 1),
    set: (page: number) => patch({ [key]: page > 1 ? String(page) : undefined }, true),
  })
}

/** Texto na URL (`?busca=maria`). Vazio sai da URL. */
export function useQueryText(key: string) {
  const route = useRoute()
  const patch = useQueryPatch()
  return computed({
    get: () => asList(route.query[key])[0] ?? '',
    set: (value: string) => patch({ [key]: value || undefined }),
  })
}

/** Um valor de uma lista fechada (`?ordem=nome`); fora da lista vale o `fallback`. */
export function useQueryChoice<T extends string>(key: string, allowed: readonly T[], fallback: T) {
  const route = useRoute()
  const patch = useQueryPatch()
  return computed({
    get: () => asList(route.query[key]).find((value): value is T => allowed.includes(value as T)) ?? fallback,
    set: (value: T) => patch({ [key]: value === fallback ? undefined : value }),
  })
}

/** Vários valores repetindo a chave (`?papel=admin&papel=support`). Só valores conhecidos. */
export function useQueryList<T extends string>(key: string, allowed: readonly T[]) {
  const route = useRoute()
  const patch = useQueryPatch()
  return computed({
    get: () => asList(route.query[key]).filter((value): value is T => allowed.includes(value as T)),
    set: (values: T[]) => patch({ [key]: values.length ? values : undefined }),
  })
}
