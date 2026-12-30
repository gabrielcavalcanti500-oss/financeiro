type DbError = { code?: string | null; message?: string | null } | null | undefined;

/**
 * Detecta erros de schema anteriores à migration de vínculo entre cartões e contas.
 * Assim as telas continuam abrindo mesmo antes de a migration ser aplicada.
 */
export function isMissingAccountLinkError(error: DbError): boolean {
  if (!error) return false;
  if (error.code === "42703" || error.code === "PGRST200") return true;

  const message = error.message ?? "";
  const mentionsLink =
    message.includes("account_id") ||
    message.includes("account_name") ||
    (message.includes("credit_cards") && message.includes("financial_accounts"));
  const missing =
    message.includes("does not exist") ||
    message.includes("Could not find") ||
    message.includes("schema cache");

  return mentionsLink && missing;
}
