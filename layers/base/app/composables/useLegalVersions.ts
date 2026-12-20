import { LEGAL_VERSIONS, type LegalDocument } from '#shared/legal'

/**
 * Versões em vigor dos documentos legais. Começa com as de `shared/legal.ts`;
 * o app que tem API troca pelas dela (`GET /api/v1/config` → `legal`), para o
 * banner e o aceite valerem a mesma versão que o servidor confere.
 */
export const useLegalVersions = () => useState<Record<LegalDocument, string>>('legal:versions', () => ({ ...LEGAL_VERSIONS }))
