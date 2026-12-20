import { toTypedSchema } from '@vee-validate/zod'
import { useForm, type GenericObject } from 'vee-validate'
import type { z } from 'zod'

/**
 * Formulário com vee-validate + zod (mensagens em pt-BR) que entende os erros
 * da API: cada `"campo": mensagem` de `errors[]` vai para o campo certo
 * (caminho com ponto, ex.: `choices.analytics`); o que não tem campo vira
 * `formError`, para mostrar no topo do formulário (`<FormAlert :error>`).
 *
 * Dê `initialValues` para todos os campos (o mapa de erros usa as chaves) e
 * não use `.default()` no schema (o adaptador do vee-validate não lê o do zod 4).
 *
 * ```ts
 * const form = useApiForm(profileSchema, { name: '' })
 * const save = form.onSubmit(values => $api('/api/v1/me', { method: 'PUT', body: values }))
 * ```
 */
export function useApiForm<S extends z.ZodType<GenericObject, GenericObject>>(schema: S, initialValues: Partial<z.input<S>>) {
  // shortcut: o tipo do adaptador ainda é do zod 3; o comportamento é o mesmo no zod 4.
  const form = useForm<z.input<S>, z.output<S>>({ validationSchema: toTypedSchema(schema as never), initialValues: initialValues as never })
  const formError = ref<ApiError | null>(null)

  /** Aplica um erro da API no formulário e devolve o `ApiError`. */
  function applyError(cause: unknown): ApiError {
    const error = toApiError(cause)
    const fields = Object.entries(error.fieldErrors)
    let unmapped = !fields.length
    for (const [path, message] of fields) {
      if (path.split('.')[0]! in (form.values as object)) form.setFieldError(path as never, message)
      else unmapped = true
    }
    if (unmapped && !error.notified) formError.value = error
    return error
  }

  /** `handleSubmit` que limpa o erro anterior e aplica o novo. */
  const onSubmit = (handler: (values: z.output<S>) => unknown) =>
    form.handleSubmit(async (values) => {
      formError.value = null
      try {
        await handler(values)
      }
      catch (cause) {
        applyError(cause)
      }
    })

  return { ...form, formError, applyError, onSubmit }
}
