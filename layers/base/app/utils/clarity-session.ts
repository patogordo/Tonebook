// Id da sessão do Microsoft Clarity desta aba (só com consentimento de
// análise). O plugin do Clarity grava; o `$api` manda em `X-Clarity-Session-Id`
// e o logger põe como tag no Sentry, para abrir a gravação do erro.
let claritySessionId: string | undefined

export const setClaritySessionId = (id: string | undefined) => {
  claritySessionId = id
}

export const getClaritySessionId = () => claritySessionId
