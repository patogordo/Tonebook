import { configure } from 'vee-validate'
import { useZodPtBr } from '#shared/validation/zod-pt-br'

export default defineNuxtPlugin(() => {
  // Mensagens do zod em português, iguais às da API.
  useZodPtBr()
  // Erro aparece ao sair do campo ou ao enviar, não a cada tecla.
  configure({ validateOnBlur: true, validateOnChange: true, validateOnInput: false, validateOnModelUpdate: false })
})
